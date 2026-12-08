import { FunctionDeclaration, Type } from '@google/genai';
import { AssistantMode, ProjectConfig } from './projects';
import { createProjectAdminClient } from './supabase-admin';

const faqToolDeclaration: FunctionDeclaration = {
  name: 'get_project_faqs',
  description:
    'Retrieve official FAQs, pricing, services, and policies for the current business/project.',
  parameters: {
    type: Type.OBJECT,
    properties: {
      topic: {
        type: Type.STRING,
        description:
          'Optional topic or keyword to filter FAQs (e.g., pricing, delivery, stages, returns). Leave empty to return all FAQs.',
      },
    },
  },
};

const orderStatusToolDeclaration: FunctionDeclaration = {
  name: 'check_order_status',
  description:
    'Look up the current progress stage and payment status of a single customer order using BOTH the order reference (at least 4 characters of the order ID) and the customer email address.',
  parameters: {
    type: Type.OBJECT,
    properties: {
      orderReference: {
        type: Type.STRING,
        description: 'Order ID or prefix shown on receipt (e.g. A1B2C3D4). Minimum 4 characters.',
      },
      customerEmail: {
        type: Type.STRING,
        description: 'The customer email address associated with the order.',
      },
    },
    required: ['orderReference', 'customerEmail'],
  },
};

const businessSummaryDeclaration: FunctionDeclaration = {
  name: 'get_business_summary',
  description:
    'Owner-only tool: Get live revenue, expenses, net profit, and order counts for a date period.',
  parameters: {
    type: Type.OBJECT,
    properties: {
      period: {
        type: Type.STRING,
        description:
          'Preset period: "today", "this_week", "this_month", "last_30_days", or "custom". Defaults to "this_month".',
      },
      startDate: {
        type: Type.STRING,
        description: 'Required if period is "custom": YYYY-MM-DD.',
      },
      endDate: {
        type: Type.STRING,
        description: 'Required if period is "custom": YYYY-MM-DD.',
      },
    },
  },
};

const inventoryAlertsDeclaration: FunctionDeclaration = {
  name: 'get_inventory_alerts',
  description:
    'Owner-only tool: Inspect inventory stock levels and find items that are low or out of stock.',
  parameters: {
    type: Type.OBJECT,
    properties: {},
  },
};

const operationalOrdersDeclaration: FunctionDeclaration = {
  name: 'get_operational_orders',
  description:
    'Owner-only tool: Break down active orders by progress stage (received, sorting, washing, drying, ironing, quality_check, ready) and list unpaid orders.',
  parameters: {
    type: Type.OBJECT,
    properties: {},
  },
};

const customerInsightsDeclaration: FunctionDeclaration = {
  name: 'get_customer_insights',
  description:
    'Owner-only tool: Get total customer count and top customers ranked by total paid spend and order volume.',
  parameters: {
    type: Type.OBJECT,
    properties: {
      limit: {
        type: Type.NUMBER,
        description: 'How many top customers to return (default 5, max 15).',
      },
    },
  },
};

export function getDeclarationsForMode(mode: AssistantMode): FunctionDeclaration[] {
  const baseTools: FunctionDeclaration[] = [faqToolDeclaration, orderStatusToolDeclaration];
  if (mode === 'owner') {
    return [
      ...baseTools,
      businessSummaryDeclaration,
      inventoryAlertsDeclaration,
      operationalOrdersDeclaration,
      customerInsightsDeclaration,
    ];
  }
  return baseTools;
}

function resolveDateRange(args: Record<string, unknown>): { startDate: string; endDate: string; label: string } {
  const now = new Date();
  const todayStr = now.toISOString().split('T')[0];
  const period = String(args.period || 'this_month');

  if (period === 'custom' && typeof args.startDate === 'string' && typeof args.endDate === 'string') {
    return { startDate: args.startDate, endDate: args.endDate, label: `${args.startDate} to ${args.endDate}` };
  }
  if (period === 'today') {
    return { startDate: todayStr, endDate: todayStr, label: `Today (${todayStr})` };
  }
  if (period === 'this_week') {
    const start = new Date(now);
    const day = start.getDay();
    const diff = day === 0 ? 6 : day - 1;
    start.setDate(start.getDate() - diff);
    const startStr = start.toISOString().split('T')[0];
    return { startDate: startStr, endDate: todayStr, label: `This week (${startStr} to ${todayStr})` };
  }
  if (period === 'last_30_days') {
    const start = new Date(now);
    start.setDate(start.getDate() - 30);
    const startStr = start.toISOString().split('T')[0];
    return { startDate: startStr, endDate: todayStr, label: `Last 30 days (${startStr} to ${todayStr})` };
  }

  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split('T')[0];
  return { startDate: monthStart, endDate: todayStr, label: `This month (${monthStart} to ${todayStr})` };
}

export async function executeToolCall(
  name: string,
  args: Record<string, unknown>,
  project: ProjectConfig,
  mode: AssistantMode
): Promise<Record<string, unknown>> {
  if (name === 'get_project_faqs') {
    const query = String(args.topic || '').trim().toLowerCase();
    const matched = query
      ? project.faqs.filter(
          (item) =>
            item.topic.toLowerCase().includes(query) ||
            item.question.toLowerCase().includes(query) ||
            item.answer.toLowerCase().includes(query)
        )
      : project.faqs;
    return {
      project: project.name,
      faqs: matched.length > 0 ? matched : project.faqs,
    };
  }

  const supabase = createProjectAdminClient(project);
  if (!supabase) {
    return {
      error: `Database is not connected yet for ${project.name}. Configure ${project.supabaseEnvPrefix}_SUPABASE_URL and ${project.supabaseEnvPrefix}_SUPABASE_SERVICE_ROLE_KEY in your AI Hub environment variables.`,
    };
  }

  if (name === 'check_order_status') {
    const ref = String(args.orderReference || '').trim().replace(/^#/, '').toLowerCase();
    const email = String(args.customerEmail || '').trim().toLowerCase();

    if (ref.length < 4 || !email.includes('@')) {
      return {
        error: 'Please provide both a valid email address and at least 4 characters of the order ID.',
      };
    }

    const { data: customers, error: custErr } = await supabase
      .from('customers')
      .select('id, name, email')
      .ilike('email', email)
      .limit(5);

    if (custErr) return { error: `Customer lookup failed: ${custErr.message}` };
    if (!customers || customers.length === 0) {
      return { found: false, message: 'No order found matching that email and order reference.' };
    }

    const customerIds = customers.map((c) => c.id);
    const { data: orders, error: ordErr } = await supabase
      .from('orders')
      .select('id, status, payment_status, progress_stage, total_price, is_deleted, created_at, ready_at, order_items(type, service_type, quantity)')
      .in('customer_id', customerIds)
      .order('created_at', { ascending: false })
      .limit(25);

    if (ordErr) return { error: `Order lookup failed: ${ordErr.message}` };

    const match = (orders || []).find((o) => o.id.toLowerCase().startsWith(ref));
    if (!match) {
      return { found: false, message: 'No order matched that reference under this email.' };
    }

    return {
      found: true,
      orderReference: match.id.slice(0, 8).toUpperCase(),
      progressStage: match.progress_stage,
      status: match.is_deleted ? 'voided' : match.status,
      paymentStatus: match.payment_status,
      totalPrice: Number(match.total_price || 0),
      createdAt: match.created_at,
      readyAt: match.ready_at,
      items: match.order_items || [],
    };
  }

  // Enforce server-side authorization boundary for all owner tools
  if (mode !== 'owner') {
    return { error: 'Unauthorized: owner insights tools are only available in verified owner mode.' };
  }

  if (name === 'get_business_summary') {
    const { startDate, endDate, label } = resolveDateRange(args);
    const [ordersRes, expensesRes, customersRes] = await Promise.all([
      supabase
        .from('orders')
        .select('id, total_price, payment_status, is_deleted, created_at')
        .gte('created_at', `${startDate}T00:00:00`)
        .lte('created_at', `${endDate}T23:59:59.999Z`),
      supabase
        .from('expenses')
        .select('id, amount, description, expense_date')
        .gte('expense_date', startDate)
        .lte('expense_date', endDate),
      supabase.from('customers').select('id', { count: 'exact', head: true }),
    ]);

    if (ordersRes.error) return { error: ordersRes.error.message };
    if (expensesRes.error) return { error: expensesRes.error.message };

    const orders = ordersRes.data || [];
    const expenses = expensesRes.data || [];

    const activeOrders = orders.filter((o) => !o.is_deleted);
    const paidOrders = activeOrders.filter((o) => o.payment_status === 'paid');
    const unpaidOrders = activeOrders.filter((o) => o.payment_status !== 'paid');
    const revenue = paidOrders.reduce((sum, o) => sum + Number(o.total_price || 0), 0);
    const totalExpenses = expenses.reduce((sum, e) => sum + Number(e.amount || 0), 0);

    return {
      period: label,
      currency: project.currency,
      revenue,
      expenses: totalExpenses,
      netProfit: revenue - totalExpenses,
      activeOrderCount: activeOrders.length,
      paidOrderCount: paidOrders.length,
      unpaidOrderCount: unpaidOrders.length,
      unpaidPotentialValue: unpaidOrders.reduce((sum, o) => sum + Number(o.total_price || 0), 0),
      voidedOrderCount: orders.filter((o) => o.is_deleted).length,
      totalCustomersAllTime: customersRes.count || 0,
      recentExpenses: expenses.slice(0, 5),
    };
  }

  if (name === 'get_inventory_alerts') {
    const { data, error } = await supabase
      .from('inventory')
      .select('item_name, quantity, unit, price, status, updated_at')
      .order('quantity', { ascending: true });

    if (error) return { error: error.message };

    const items = data || [];
    const lowStock = items.filter((item) => item.quantity <= 5 || item.status !== 'good');
    return {
      totalItems: items.length,
      lowStockCount: lowStock.length,
      lowStockItems: lowStock,
      allItems: items,
    };
  }

  if (name === 'get_operational_orders') {
    const { data, error } = await supabase
      .from('orders')
      .select('id, total_price, status, payment_status, progress_stage, is_deleted, created_at, customer:customers(name)')
      .eq('is_deleted', false)
      .order('created_at', { ascending: false })
      .limit(100);

    if (error) return { error: error.message };

    const orders = data || [];
    const byStage: Record<string, number> = {};
    for (const order of orders) {
      const stage = order.progress_stage || 'unknown';
      byStage[stage] = (byStage[stage] || 0) + 1;
    }

    const unpaid = orders
      .filter((o) => o.payment_status !== 'paid')
      .slice(0, 10)
      .map((o) => ({
        orderReference: o.id.slice(0, 8).toUpperCase(),
        customerName: (o.customer as { name?: string } | null)?.name || 'Walk-in',
        totalPrice: Number(o.total_price || 0),
        progressStage: o.progress_stage,
        createdAt: o.created_at,
      }));

    return {
      sampleSize: orders.length,
      stageBreakdown: byStage,
      recentUnpaidOrders: unpaid,
    };
  }

  if (name === 'get_customer_insights') {
    const limit = Math.min(Math.max(Number(args.limit || 5), 1), 15);
    const { data, error } = await supabase
      .from('orders')
      .select('total_price, payment_status, is_deleted, customer:customers(id, name, email, phone)')
      .eq('is_deleted', false)
      .eq('payment_status', 'paid')
      .limit(500);

    if (error) return { error: error.message };

    const totals = new Map<string, { name: string; email: string; orders: number; totalSpent: number }>();
    for (const row of data || []) {
      const cust = row.customer as { id?: string; name?: string; email?: string } | null;
      if (!cust?.id) continue;
      const existing = totals.get(cust.id) || {
        name: cust.name || 'Customer',
        email: cust.email || '',
        orders: 0,
        totalSpent: 0,
      };
      existing.orders += 1;
      existing.totalSpent += Number(row.total_price || 0);
      totals.set(cust.id, existing);
    }

    const topCustomers = Array.from(totals.values())
      .sort((a, b) => b.totalSpent - a.totalSpent)
      .slice(0, limit);

    return {
      analyzedPaidOrders: (data || []).length,
      topCustomers,
    };
  }

  return { error: `Unknown tool: ${name}` };
}
