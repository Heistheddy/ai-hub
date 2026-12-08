/**
 * Multi-Project Registry
 * ----------------------
 * Add any website or business here so it can share this AI Hub via:
 *   <script src="https://your-hub.vercel.app/widget.js" data-project="your-project-id"></script>
 * or POST /api/chat with { projectId: "your-project-id" }.
 *
 * Anyone forking this repository can replace or add entries below, customize
 * systemInstructions and faqs, and configure allowedOrigins for CORS.
 */
export type AssistantMode = 'customer' | 'owner';

export interface FaqItem {
  topic: string;
  question: string;
  answer: string;
}

export interface ProjectConfig {
  id: string;
  name: string;
  tagline: string;
  brandColor: string;
  currency: string;
  allowedOrigins: string[];
  supabaseEnvPrefix?: 'HENNIXX' | 'BWITTY';
  systemInstructions: string;
  samplePrompts: {
    customer: string[];
    owner: string[];
  };
  faqs: FaqItem[];
}

export const PROJECTS: Record<string, ProjectConfig> = {
  'hennixx-wash': {
    id: 'hennixx-wash',
    name: 'Hennixx Wash',
    tagline: 'Laundry Support, FAQs & Business Insights',
    brandColor: '#4f46e5',
    currency: '₦ (NGN)',
    allowedOrigins: [
      'https://hennixxwash.ng',
      'https://www.hennixxwash.ng',
      'http://localhost:3000',
    ],
    supabaseEnvPrefix: 'HENNIXX',
    systemInstructions: `You are the official AI Assistant for Hennixx Wash, a modern laundry and dry cleaning service in Nigeria.
- Be warm, concise, accurate, and helpful.
- Never invent order statuses, prices, or financial numbers. Always use the provided tools when checking live order status or business metrics.
- For prices in Nigeria, format amounts in Naira (₦) with comma separators (e.g. ₦1,500).
- In CUSTOMER mode: only answer FAQs, pricing, service questions, and single-order status lookups when the user provides their order reference/ID and email. Never reveal revenue, expenses, profit, or other customers' information.
- In OWNER mode: you are a sharp business insights copilot for the business owner/tech admin. Summarize revenue, expenses, net profit, unpaid orders, order pipeline stages, inventory stock alerts, and customer trends clearly with bullet points.`,
    samplePrompts: {
      customer: [
        'How much do you charge for a Senator and a Duvet?',
        'What are the laundry progress stages?',
        'Check my order status',
      ],
      owner: [
        'How much revenue, expenses, and net profit did we make this month?',
        'Which inventory items are low or need restocking?',
        'How many unpaid or in-progress orders do we have right now?',
      ],
    },
    faqs: [
      {
        topic: 'Pricing',
        question: 'What are the standard laundry prices at Hennixx Wash?',
        answer:
          'Standard item pricing (Wash & Iron / Dry Cleaning base rates): Shirt ₦700, Trouser ₦700, Jean Trouser ₦1,000, Shorts ₦700, Gown ₦700, Etibo ₦700, Joggers ₦700, Senator (Up & Down) ₦1,500, Blazer/Jacket ₦1,000, Complete Suit ₦2,000, Coverall ₦2,000, Bed Sheet ₦700, Small Towel ₦500, Big Towel ₦1,000, Duvet ₦1,500–₦2,000 (based on size), Cotton ₦1,000–₦3,000 (based on size & fabric).',
      },
      {
        topic: 'Order Tracking & Stages',
        question: 'How do I track my laundry order and what do the stages mean?',
        answer:
          'Every order moves through 7 stages: 1) Received, 2) Sorting, 3) Washing, 4) Drying, 5) Ironing, 6) Quality Check, and 7) Ready for pickup. Customers receive automated email updates and receipts as orders progress.',
      },
      {
        topic: 'Receipts & Notifications',
        question: 'Do I get a receipt when I drop off laundry?',
        answer:
          'Yes! Once payment is confirmed at the POS, Hennixx Wash automatically sends an itemized receipt to the customer email on file and emails progress notifications as garments move toward Ready status.',
      },
      {
        topic: 'Special Garments',
        question: 'Do Duvet and Cotton prices vary?',
        answer:
          'Yes. Duvets range from ₦1,500 to ₦2,000 depending on size/thickness, and Cotton fabrics range from ₦1,000 to ₦3,000 depending on size and fabric care requirements.',
      },
    ],
  },
  bwitty: {
    id: 'bwitty',
    name: 'Bwitty',
    tagline: 'E-Commerce Customer Support & Store Insights',
    brandColor: '#0ea5e9',
    currency: '₦ (NGN)',
    allowedOrigins: [
      'https://bwitty.com.ng',
      'https://www.bwitty.com.ng',
      'http://localhost:3000',
    ],
    supabaseEnvPrefix: 'BWITTY',
    systemInstructions: `You are the official AI Assistant for Bwitty (bwitty.com.ng), an online e-commerce store.
- Be friendly, clear, and solution-oriented.
- Help customers with product questions, shipping, returns, payment, and order FAQs.
- If a question asks for store-specific details not listed in the FAQ or connected database (such as exact current stock of an unlinked SKU or custom delivery fee for an unlisted city), clearly tell the customer how to reach Bwitty support instead of guessing.
- In OWNER mode: help analyze orders, revenue, and stock once Bwitty database credentials are connected.`,
    samplePrompts: {
      customer: [
        'How does delivery work on Bwitty?',
        'What is your return and exchange policy?',
        'What payment methods do you accept?',
      ],
      owner: [
        'Is Bwitty database connected yet?',
        'Summarize store orders for this month',
        'Check low-stock products',
      ],
    },
    faqs: [
      {
        topic: 'Delivery',
        question: 'How long does delivery take?',
        answer:
          'Orders placed on bwitty.com.ng are processed promptly after confirmation. Contact support with your order number if you need express dispatch or custom delivery arrangements.',
      },
      {
        topic: 'Returns & Exchanges',
        question: 'What is the return or exchange policy?',
        answer:
          'Items that arrive damaged, defective, or incorrect are eligible for review and replacement/return. Keep original packaging intact and reach out with your order details.',
      },
      {
        topic: 'Payments',
        question: 'How can I pay for my order?',
        answer:
          'Bwitty supports online checkout methods shown at checkout on bwitty.com.ng. If a payment fails or is pending confirmation, share your reference with support.',
      },
    ],
  },
};

export function getProjectConfig(projectId: string): ProjectConfig | null {
  return PROJECTS[projectId] || null;
}

export function listPublicProjects() {
  return Object.values(PROJECTS).map((project) => ({
    id: project.id,
    name: project.name,
    tagline: project.tagline,
    brandColor: project.brandColor,
    currency: project.currency,
    samplePrompts: project.samplePrompts,
    hasDatabaseConfigured: hasProjectDatabase(project),
  }));
}

export function getProjectSupabaseCredentials(project: ProjectConfig) {
  if (!project.supabaseEnvPrefix) return null;
  const prefix = project.supabaseEnvPrefix;
  const url = process.env[`${prefix}_SUPABASE_URL`] || '';
  const anonKey = process.env[`${prefix}_SUPABASE_ANON_KEY`] || '';
  const serviceRoleKey = process.env[`${prefix}_SUPABASE_SERVICE_ROLE_KEY`] || '';
  return { url, anonKey, serviceRoleKey };
}

export function hasProjectDatabase(project: ProjectConfig): boolean {
  const creds = getProjectSupabaseCredentials(project);
  return Boolean(creds?.url && (creds?.serviceRoleKey || creds?.anonKey));
}
