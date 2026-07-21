import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

// ─── Template data (mirrors src/data/templates.jsx) ──────────────────────────

const img = (id, w = 1200) =>
  `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w}&q=80`;

const templates = [
  {
    id: 'budget',
    slug: 'budget-management-system',
    name: 'Budget Management System',
    icon: 'budget',
    category: 'Finance & Government',
    accent: '#1E5BFF',
    gradient: 'linear-gradient(135deg,#1E5BFF 0%,#0B1B3B 100%)',
    tagline: 'Plan, allocate, and track public or corporate budgets with full accountability.',
    description:
      'A centralized platform for preparing annual budgets, managing allocations across departments, monitoring expenditure in real time, and producing audit-ready financial reports. Designed to meet the transparency requirements of government agencies and the rigor of corporate finance teams.',
    image: img('1554224155-6726b3ff858f'),
    benefits: [
      'Real-time visibility into committed vs. available funds',
      'Multi-level approval chains with full audit trails',
      'Automated variance and burn-rate alerts',
      'Export-ready statutory and management reports',
    ],
    modules: [
      'Budget Preparation',
      'Allocation & Virement',
      'Expenditure Tracking',
      'Procurement Linkage',
      'Approvals & Workflow',
      'Financial Reporting',
    ],
    stack: ['React', 'Node.js / .NET', 'PostgreSQL', 'Redis', 'Docker'],
    useCases: [
      'Government ministries & local councils',
      'Enterprises managing departmental budgets',
      'NGOs reporting to multiple donors',
    ],
    metrics: [
      { label: 'Reporting time saved', value: '70%' },
      { label: 'Approval cycle', value: '3× faster' },
    ],
  },
  {
    id: 'technical',
    slug: 'technical-request-system',
    name: 'Technical Request System',
    icon: 'technical',
    category: 'Operations',
    accent: '#7C3AED',
    gradient: 'linear-gradient(135deg,#7C3AED 0%,#3B1B6B 100%)',
    tagline: 'Capture, route, and resolve technical and service requests from one queue.',
    description:
      'A structured intake and resolution platform for technical, maintenance, and service requests. Requests are logged, categorized, automatically routed to the right team, and tracked against SLAs — with complete visibility for requesters and managers alike.',
    image: img('1581092160562-40aa08e78837'),
    benefits: [
      'Single intake channel for all technical requests',
      'SLA timers with automatic escalation',
      'Knowledge base to deflect repeat issues',
      'Satisfaction scoring on every resolution',
    ],
    modules: [
      'Request Intake',
      'Smart Routing',
      'SLA & Escalation',
      'Asset Linkage',
      'Knowledge Base',
      'Performance Dashboards',
    ],
    stack: ['React', 'Node.js', 'PostgreSQL', 'WebSockets', 'Docker'],
    useCases: [
      'IT & facilities help desks',
      'Engineering & maintenance teams',
      'Shared-service centers',
    ],
    metrics: [
      { label: 'First-response time', value: '-58%' },
      { label: 'SLA compliance', value: '96%' },
    ],
  },
  {
    id: 'inventory',
    slug: 'inventory-management-system',
    name: 'Inventory Management System',
    icon: 'inventory',
    category: 'Supply Chain',
    accent: '#12C2A0',
    gradient: 'linear-gradient(135deg,#12C2A0 0%,#0B5C4D 100%)',
    tagline: 'Know exactly what you have, where it is, and when to reorder.',
    description:
      'End-to-end stock control across multiple stores and warehouses. Track goods received and issued, manage reorder points, run stock-takes with barcode or QR scanning, and keep valuation accurate for finance — all in real time.',
    image: img('1553413077-190dd305871c'),
    benefits: [
      'Live stock levels across all locations',
      'Automated reorder points & low-stock alerts',
      'Barcode / QR scanning for fast counts',
      'Accurate valuation for finance reconciliation',
    ],
    modules: [
      'Goods Receipt & Issue',
      'Multi-warehouse',
      'Reorder Automation',
      'Stock-take & Adjustments',
      'Supplier Management',
      'Valuation Reports',
    ],
    stack: ['React', 'Node.js', 'PostgreSQL', 'Redis', 'Docker'],
    useCases: [
      'Warehouses & distribution centers',
      'Retail & pharmacy chains',
      'Manufacturing stores',
    ],
    metrics: [
      { label: 'Stock accuracy', value: '99.2%' },
      { label: 'Carrying cost', value: '-24%' },
    ],
  },
  {
    id: 'asset',
    slug: 'asset-management-system',
    name: 'Asset Management System',
    icon: 'asset',
    category: 'Operations',
    accent: '#0EA5E9',
    gradient: 'linear-gradient(135deg,#0EA5E9 0%,#0B3A5C 100%)',
    tagline: 'Track every asset across its full lifecycle — from purchase to disposal.',
    description:
      'A complete fixed-asset register with QR-tagged tracking, assignment and transfer history, maintenance scheduling, depreciation, and disposal workflows. Keep auditors satisfied and assets accountable across your entire organization.',
    image: img('1581094794329-c8112a89af12'),
    benefits: [
      'QR-tagged assets with custody history',
      'Automated depreciation schedules',
      'Preventive maintenance reminders',
      'Audit-ready asset registers',
    ],
    modules: [
      'Asset Register',
      'QR Tagging & Tracking',
      'Assignments & Transfers',
      'Maintenance Scheduling',
      'Depreciation',
      'Disposal Workflow',
    ],
    stack: ['React', 'Node.js / .NET', 'PostgreSQL', 'Mobile (React Native)'],
    useCases: [
      'Government asset registers',
      'Enterprises with distributed equipment',
      'Schools, hospitals & utilities',
    ],
    metrics: [
      { label: 'Lost assets', value: '-81%' },
      { label: 'Audit prep time', value: '-65%' },
    ],
  },
  {
    id: 'document',
    slug: 'document-tracking-system',
    name: 'Document Tracking System',
    icon: 'document',
    category: 'Governance',
    accent: '#F59E0B',
    gradient: 'linear-gradient(135deg,#F59E0B 0%,#7A4A06 100%)',
    tagline: 'Never lose a file again — track documents through every desk and decision.',
    description:
      'Register incoming and outgoing correspondence, route files through approval desks, and see exactly where any document is and who has it. Includes digital signatures, version control, and a searchable archive for instant retrieval.',
    image: img('1450101499163-c8848c66ca85'),
    benefits: [
      'Real-time location of every document',
      'Configurable routing & approval desks',
      'Digital signatures & version control',
      'Searchable, secure central archive',
    ],
    modules: [
      'Correspondence Register',
      'Routing & Tracking',
      'Approvals & Signatures',
      'Version Control',
      'Archiving & Search',
      'Access Control',
    ],
    stack: ['React', 'Node.js', 'PostgreSQL', 'Elasticsearch', 'Object Storage'],
    useCases: [
      'Government registries & secretariats',
      'Legal & compliance departments',
      'Corporate records management',
    ],
    metrics: [
      { label: 'Retrieval time', value: 'seconds' },
      { label: 'Misplaced files', value: '~0' },
    ],
  },
  {
    id: 'hr',
    slug: 'hr-management-system',
    name: 'HR Management System',
    icon: 'hr',
    category: 'People',
    accent: '#EC4899',
    gradient: 'linear-gradient(135deg,#EC4899 0%,#6B1741 100%)',
    tagline: 'A single home for your people — records, leave, payroll, and performance.',
    description:
      'Manage the full employee lifecycle: digital records, leave and attendance, payroll inputs, performance reviews, and self-service for staff. Gives HR teams time back and gives employees a modern, transparent experience.',
    image: img('1521737604893-d14cc237f11d'),
    benefits: [
      'Centralized digital employee records',
      'Self-service leave & attendance',
      'Payroll-ready data & approvals',
      'Structured performance reviews',
    ],
    modules: [
      'Employee Records',
      'Leave & Attendance',
      'Payroll Inputs',
      'Performance Reviews',
      'Recruitment',
      'Employee Self-service',
    ],
    stack: ['React', 'Node.js', 'PostgreSQL', 'Mobile (React Native)'],
    useCases: [
      'Public-sector HR departments',
      'Growing companies (50–5,000 staff)',
      'Multi-branch organizations',
    ],
    metrics: [
      { label: 'HR admin time', value: '-50%' },
      { label: 'Leave processing', value: 'same-day' },
    ],
  },
  {
    id: 'helpdesk',
    slug: 'service-desk-system',
    name: 'Service Desk & CRM',
    icon: 'helpdesk',
    category: 'Customer Experience',
    accent: '#14B8A6',
    gradient: 'linear-gradient(135deg,#14B8A6 0%,#0B4A45 100%)',
    tagline: 'Turn every customer interaction into a tracked, resolved, measurable case.',
    description:
      'A unified service desk and lightweight CRM that captures tickets across email, chat, and phone, links them to customer profiles, and drives them to resolution with SLAs, automations, and satisfaction tracking.',
    image: img('1556745757-8d76bdb6984b'),
    benefits: [
      'Omni-channel ticket capture',
      'Customer 360 with interaction history',
      'Automations & canned responses',
      'CSAT and team performance metrics',
    ],
    modules: [
      'Ticketing',
      'Customer Profiles',
      'Live Chat',
      'Automations',
      'SLA Management',
      'Satisfaction Surveys',
    ],
    stack: ['React', 'Node.js', 'PostgreSQL', 'WebSockets', 'Redis'],
    useCases: [
      'Customer support centers',
      'Public service one-stop desks',
      'B2B account management',
    ],
    metrics: [
      { label: 'CSAT', value: '4.7 / 5' },
      { label: 'Resolution time', value: '-44%' },
    ],
  },
  {
    id: 'fleet',
    slug: 'fleet-management-system',
    name: 'Fleet Management System',
    icon: 'fleet',
    category: 'Logistics',
    accent: '#6366F1',
    gradient: 'linear-gradient(135deg,#6366F1 0%,#272A6B 100%)',
    tagline: 'Keep vehicles running, costs down, and journeys accountable.',
    description:
      'Manage vehicles, drivers, fuel, maintenance, and trips in one platform with optional GPS/GIS mapping. Reduce downtime with preventive maintenance and control costs with fuel and utilization analytics.',
    image: img('1502920514313-52581002a659'),
    benefits: [
      'Vehicle & driver registry with documents',
      'Fuel and maintenance cost tracking',
      'Trip logs with optional GIS mapping',
      'Preventive maintenance scheduling',
    ],
    modules: [
      'Vehicle Registry',
      'Driver Management',
      'Fuel Tracking',
      'Maintenance',
      'Trip & Dispatch',
      'GIS Mapping',
    ],
    stack: ['React', 'Node.js', 'PostgreSQL', 'Mapbox / Leaflet', 'Mobile'],
    useCases: [
      'Government & municipal fleets',
      'Logistics & delivery companies',
      'Field-service organizations',
    ],
    metrics: [
      { label: 'Vehicle downtime', value: '-37%' },
      { label: 'Fuel waste', value: '-22%' },
    ],
  },
];

// ─── Feature data (mirrors src/data/features.jsx) ────────────────────────────

const features = [
  {
    id: 'qr',
    icon: 'qr',
    name: 'QR Code Tracking',
    category: 'Operations',
    description: 'Tag assets, documents, or inventory with scannable QR codes for instant lookup.',
    complexity: 2,
    value: 'Speeds up audits and field tracking',
  },
  {
    id: 'sms',
    icon: 'sms',
    name: 'SMS Notifications',
    category: 'Communication',
    description: 'Send transactional alerts and reminders directly to users by SMS.',
    complexity: 2,
    value: 'Reaches users without internet access',
  },
  {
    id: 'email',
    icon: 'email',
    name: 'Email Notifications',
    category: 'Communication',
    description: 'Branded, templated email alerts for approvals, updates, and digests.',
    complexity: 1,
    value: 'Keeps stakeholders informed automatically',
  },
  {
    id: 'mobile',
    icon: 'mobile',
    name: 'Mobile Applications',
    category: 'Platform',
    description: 'Native iOS & Android companion apps with offline-first capability.',
    complexity: 5,
    value: 'Field teams work anywhere, anytime',
  },
  {
    id: 'gis',
    icon: 'gis',
    name: 'GIS Mapping',
    category: 'Analytics',
    description: 'Visualize assets, requests, and routes on interactive maps.',
    complexity: 4,
    value: 'Spatial insight for field operations',
  },
  {
    id: 'analytics',
    icon: 'analytics',
    name: 'Analytics Dashboards',
    category: 'Analytics',
    description: 'Real-time KPIs, trends, and drill-downs tailored to each role.',
    complexity: 3,
    value: 'Decisions backed by live data',
  },
  {
    id: 'workflow',
    icon: 'workflow',
    name: 'Approval Workflows',
    category: 'Governance',
    description: 'Configurable multi-step approvals with delegation and escalation.',
    complexity: 4,
    value: 'Enforces policy and accountability',
  },
  {
    id: 'signature',
    icon: 'signature',
    name: 'Digital Signatures',
    category: 'Governance',
    description: 'Legally-aware e-signatures with tamper-evident audit trails.',
    complexity: 3,
    value: 'Paperless, compliant sign-off',
  },
  {
    id: 'rbac',
    icon: 'rbac',
    name: 'Role-Based Access Control',
    category: 'Security',
    description: 'Granular permissions by role, department, and data scope.',
    complexity: 3,
    value: 'Right access for the right people',
  },
  {
    id: 'audit',
    icon: 'audit',
    name: 'Audit Logs',
    category: 'Security',
    description: 'Immutable record of who did what, when, and from where.',
    complexity: 2,
    value: 'Compliance and forensic readiness',
  },
  {
    id: 'ai',
    icon: 'ai',
    name: 'AI Assistance',
    category: 'Intelligence',
    description: 'Smart search, summaries, and recommendations powered by Claude.',
    complexity: 4,
    value: 'Augments staff with AI productivity',
  },
  {
    id: 'chat',
    icon: 'chat',
    name: 'Chat Systems',
    category: 'Communication',
    description: 'In-app messaging and live chat between users and teams.',
    complexity: 3,
    value: 'Faster collaboration in context',
  },
  {
    id: 'files',
    icon: 'files',
    name: 'File Management',
    category: 'Platform',
    description: 'Secure upload, preview, versioning, and sharing of documents.',
    complexity: 2,
    value: 'One source of truth for files',
  },
  {
    id: 'payments',
    icon: 'payments',
    name: 'Payment Integration',
    category: 'Platform',
    description: 'Collect payments via cards, mobile money, and bank transfer.',
    complexity: 4,
    value: 'Monetize and reconcile in-app',
  },
  {
    id: 'reporting',
    icon: 'reporting',
    name: 'Reporting Tools',
    category: 'Analytics',
    description: 'Build, schedule, and export custom reports in PDF & Excel.',
    complexity: 3,
    value: 'Insight delivered to inboxes',
  },
];

// ─── Seed ─────────────────────────────────────────────────────────────────────

async function main() {
  console.log('Seeding templates...');
  for (const t of templates) {
    await prisma.template.upsert({
      where: { id: t.id },
      update: t,
      create: t,
    });
  }
  console.log(`  ${templates.length} templates seeded.`);

  console.log('Seeding features...');
  for (const f of features) {
    await prisma.feature.upsert({
      where: { id: f.id },
      update: f,
      create: f,
    });
  }
  console.log(`  ${features.length} features seeded.`);

  console.log('Seeding users...');
  const demoUsers = [
    { name: 'Demo Admin', email: 'admin@demo.com', password: 'Admin@2025', role: 'admin' },
    { name: 'Demo Staff', email: 'staff@demo.com', password: 'Staff@2025', role: 'staff' },
    { name: 'Demo Client', email: 'client@demo.com', password: 'Client@2025', role: 'client' },
  ];
  for (const u of demoUsers) {
    const hash = await bcrypt.hash(u.password, 10);
    await prisma.user.upsert({
      where: { email: u.email },
      update: { name: u.name, role: u.role },
      create: { name: u.name, email: u.email, password: hash, role: u.role },
    });
  }
  console.log(`  ${demoUsers.length} users seeded.`);

  console.log('Done.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
