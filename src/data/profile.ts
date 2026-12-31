import type { ProjectCategory, ProjectStatus } from '../types/cms';

export interface SkillItem {
  name: string;
  detail: string;
  bullets?: string[];
  level?: number;
  showProficiency?: boolean;
  icon?: string;
}

export interface SkillCategory {
  id: string;
  title: string;
  summary: string;
  icon?: string;
  items: SkillItem[];
}

export interface EducationEntry {
  id: string;
  period: string;
  category: 'Education' | 'Focus Area' | 'Milestone' | 'Experience';
  title: string;
  organization: string;
  description: string;
  highlights: string[];
}

export interface InferredProjectMeta {
  category: ProjectCategory;
  status: ProjectStatus;
  features: string[];
  challenges: string;
  solution: string;
  learningOutcomes: string;
}

export const HIDDEN_REPO_NAMES = new Set<string>([
  'ai-chatbot',
  'chrono-void',
  'e-commerce',
  'e-commerce.',
  'highway-hero',
  'job-portal',
  'ludo-champion',
  'portfolio',
  'portfolio.',
  'portfolio_',
  'premium-store',
  'professional-job-portal.',
  'software-code',
  'watsapp',
  'website',
]);

export const DEVELOPER_PROFILE = {
  displayName: 'Mahnoor',
  handle: 'realMahnoor',
  roleTitle: 'Python Developer | Aspiring AI Developer',
  location: 'Remote · Worldwide',
  availabilityStatus: 'Open to Python, AI & Full-Stack Internships / Roles',
  email: 'mahnoorkn9900121@gmail.com',
  whatsappNumber: '923708738370',
  whatsappDisplay: '03708738370',
  githubUrl: 'https://github.com/realMahnoor',
  linkedinUrl: 'https://www.linkedin.com/in/mahnoorkn9900121-ops',
  heroWorkspaceImage: '/src/assets/images/hero_developer_workspace_1796733620658.webp',
  intro:
    'Python Developer and Aspiring AI Developer—building data-centric Python workflows with Pandas and NumPy alongside responsive React, Next.js, and AI-enabled web applications.',
  aboutParagraphs: [
    'I am Mahnoor, a Python Developer and Aspiring AI Developer focused on building practical Artificial Intelligence interfaces, structured Python data workflows, and fast TypeScript web applications.',
    'Across my public GitHub repositories, I have shipped conversational AI chatbots, exploratory Jupyter and Pandas notebooks, e-commerce storefronts, job portals, messaging interfaces, and interactive browser games deployed to Vercel.',
    'My engineering workflow connects analytical rigor in Python (Pandas, NumPy, data cleaning, exploratory data analysis) with accessible React, Next.js, Tailwind CSS, and GSAP frontend craft—turning ambitious ideas into maintainable, production-ready software.',
  ],
  careerGoals: [
    'Develop grounded LLM, RAG, and AI agent workflows backed by clean Python and TypeScript APIs.',
    'Expand applied Data Analysis and Machine Learning engineering with Pandas, NumPy, and reproducible notebooks.',
    'Ship responsive, accessible full-stack web experiences with thoughtful UI craft and secure-by-default engineering.',
  ],
  cvSummary:
    'Python Developer and Aspiring AI Developer with experience shipping full-stack React/Next.js/TypeScript web applications, conversational AI interfaces, and exploratory Python & Pandas data workflows.',
  cvEducation:
    'Self-Directed Software Engineering, Python Data Workflows & Applied AI Track',
  cvFocusAreas: [
    'Python, Pandas & NumPy Data Analysis',
    'Conversational AI, Prompt Engineering & RAG Concepts',
    'React, Next.js, TypeScript & Tailwind CSS',
  ],
  cvLanguages: ['English (Professional)', 'Urdu (Native)'],
  featuredRepoNames: [
    'PromptVision.AI',
    'SOLIS-ATELIER',
    'E-commerce-website',
    'professional-ai-chatbot',
    'jobportal',
    'pandas',
  ],
  featuredRepoImages: {
    'SOLIS-ATELIER': '/src/assets/images/project_solis_atelier_1796733621142.webp',
    'E-commerce-website': '/src/assets/images/project_commerce_platform_1796733623532.webp',
    'E-commerce': '/src/assets/images/project_ecommerce_shop_1797245682870.webp',
    'professional-ai-chatbot': '/src/assets/images/project_ai_conversational_1796733623675.webp',
    'PromptVision.AI': '/src/assets/images/project_promptvision_ai_1797245681959.webp',
    'chrono-void': '/src/assets/images/project_chrono_void_1797085233574.webp',
    jobportal: '/src/assets/images/project_job_portal_1797085234772.webp',
    'software-code': '/src/assets/images/project_software_code_1797245681624.webp',
    'premium-store': '/src/assets/images/project_premium_store_1797245682570.webp',
    'ludo-champion': '/src/assets/images/project_ludo_champion_1797085233913.webp',
    'highway-hero': '/src/assets/images/project_highway_hero_1797085235529.webp',
    pandas: '/src/assets/images/project_pandas_data_1797085234476.webp',
    watsapp: '/src/assets/images/project_watsapp_chat_1797085236413.webp',
  } as Record<string, string>,
};

export const SKILL_CATEGORIES: SkillCategory[] = [
  {
    id: 'frontend',
    title: '1. Frontend Development',
    summary:
      'Building fast, responsive, and accessible web interfaces with React, Next.js, semantic HTML5/CSS3, and token-driven Tailwind CSS.',
    icon: 'react',
    items: [
      {
        name: 'HTML5',
        detail: 'Semantic, accessible document structure optimized for SEO and screen readers.',
        bullets: [
          'Semantic landmarks, ARIA roles, and clean keyboard navigation',
          'SEO metadata, OpenGraph structure, and structured markup',
        ],
        level: 0,
        showProficiency: false,
        icon: 'html5',
      },
      {
        name: 'CSS3',
        detail: 'Responsive Grid/Flex layouts, custom properties, and polished micro-transitions.',
        bullets: [
          'Fluid Grid & Flexbox systems across mobile, tablet, and desktop',
          'Custom CSS variables, light/dark themes, and GPU-safe transitions',
        ],
        level: 0,
        showProficiency: false,
        icon: 'css3',
      },
      {
        name: 'React.js',
        detail: 'Modular component architecture, custom hooks, and responsive client state.',
        bullets: [
          'Reusable functional components with strict TypeScript props',
          'Lazy code-splitting, Suspense boundaries, and clean state hooks',
        ],
        level: 0,
        showProficiency: false,
        icon: 'react',
      },
      {
        name: 'Next.js',
        detail: 'App Router architecture, hybrid rendering patterns, and SEO-friendly web apps.',
        bullets: [
          'File-based App Router layouts, metadata, and route organization',
          'Fast page delivery with optimized assets and image loading',
        ],
        level: 0,
        showProficiency: false,
        icon: 'nextjs',
      },
      {
        name: 'Tailwind CSS',
        detail: 'Design-token styling, dark mode parity, and consistent visual hierarchy.',
        bullets: [
          'Cohesive spacing, typography, and color-token utility systems',
          'Seamless light/dark mode styling with WCAG contrast discipline',
        ],
        level: 0,
        showProficiency: false,
        icon: 'tailwind',
      },
      {
        name: 'Responsive UI/UX Design',
        detail: 'Mobile-first layouts, crisp visual hierarchy, and thoughtful interaction flows.',
        bullets: [
          'Touch-friendly mobile controls and zero-overflow responsive grids',
          'Clean visual rhythm, accessible contrast, and reduced-motion support',
        ],
        level: 0,
        showProficiency: false,
        icon: 'figma',
      },
    ],
  },
  {
    id: 'ai',
    title: '2. AI & Machine Learning',
    summary:
      'Designing grounded conversational AI assistants, prompt engineering workflows, retrieval-augmented patterns, and applied ML foundations.',
    icon: 'brain',
    items: [
      {
        name: 'Artificial Intelligence (AI)',
        detail: 'Applying practical AI capabilities to solve real user-facing workflows.',
        bullets: [
          'Translating user problems into reliable AI-assisted web features',
          'Evaluating responses for clarity, relevance, and factual grounding',
        ],
        level: 0,
        showProficiency: false,
        icon: 'brain',
      },
      {
        name: 'Generative AI & LLMs',
        detail: 'Integrating Gemini and modern language models via secure server-side proxies.',
        bullets: [
          'Backend API proxy routes that keep model credentials off the client',
          'Multi-turn conversational state and graceful fallback handling',
        ],
        level: 0,
        showProficiency: false,
        icon: 'sparkles',
      },
      {
        name: 'Prompt Engineering',
        detail: 'Structured system instructions, output constraints, and grounded tone control.',
        bullets: [
          'Clear role framing, JSON/schema constraints, and concise guardrails',
          'Iterative prompt tuning to reduce ambiguity and off-topic replies',
        ],
        level: 0,
        showProficiency: false,
        icon: 'message',
      },
      {
        name: 'RAG Concepts',
        detail: 'Context retrieval scoring, grounding pipelines, and hallucination prevention.',
        bullets: [
          'Knowledge-base chunking and keyword/relevance context selection',
          'Injecting verified local context so answers stay accurate',
        ],
        level: 0,
        showProficiency: false,
        icon: 'rag',
      },
      {
        name: 'Machine Learning & Deep Learning',
        detail: 'Core supervised/unsupervised modeling and neural network fundamentals.',
        bullets: [
          'Understanding train/test splits, feature preparation, and evaluation',
          'Foundational classification, regression, and neural network concepts',
        ],
        level: 0,
        showProficiency: false,
        icon: 'network',
      },
      {
        name: 'AI Chatbots & Automation',
        detail: 'Conversational threads, starter prompts, streaming feedback, and UX guardrails.',
        bullets: [
          'Built ai-chatbot & professional-ai-chatbot TypeScript web apps',
          'Copyable responses, prompt chips, and safe error recovery states',
        ],
        level: 0,
        showProficiency: false,
        icon: 'bot',
      },
    ],
  },
  {
    id: '3d-creative',
    title: '3. 3D & Creative Development',
    summary:
      'Crafting interactive Three.js WebGL experiences, procedural 3D scenes, and fluid GSAP motion choreography tuned for smooth performance.',
    icon: 'threejs',
    items: [
      {
        name: 'Three.js',
        detail: 'Building interactive 3D scenes, procedural assemblies, and orbitable viewports.',
        bullets: [
          'Multi-part procedural 3D geometry with PBR lighting & reflections',
          'Memory-safe resource disposal, lazy loading, and visibility pausing',
        ],
        level: 0,
        showProficiency: false,
        icon: 'threejs',
      },
      {
        name: 'WebGL',
        detail: 'GPU-accelerated browser rendering with adaptive quality and fallback safety.',
        bullets: [
          'Adaptive pixel ratio, anti-aliasing, and context-loss recovery',
          'Smooth particle systems and lightweight real-time visual effects',
        ],
        level: 0,
        showProficiency: false,
        icon: 'webgl',
      },
      {
        name: 'Interactive 3D Experiences',
        detail: 'Pointer-responsive 3D product showcases, skill constellations, and camera orbits.',
        bullets: [
          'Raycasting hover/click inspection paired with clean UI readouts',
          'Orbit controls, subtle parallax tilt, and reduced-motion fallbacks',
        ],
        level: 0,
        showProficiency: false,
        icon: 'creative3d',
      },
      {
        name: 'GSAP & ScrollTrigger',
        detail: 'FLIP state transitions, scroll-linked reveals, and staggered UI choreography.',
        bullets: [
          'Smooth Flip.getState() / Flip.from() carousel rearrangements',
          'Viewport-gated ScrollTrigger entrances and GPU-composited easing',
        ],
        level: 0,
        showProficiency: false,
        icon: 'gsap',
      },
    ],
  },
  {
    id: 'python-ecosystem',
    title: '4. Python & Data Analysis',
    summary:
      'Transforming raw datasets into clean, reproducible insights with Pandas, NumPy, and structured Jupyter Notebook workflows.',
    icon: 'pandas',
    items: [
      {
        name: 'Pandas',
        detail: 'DataFrame cleaning, schema validation, grouping, and exploratory analysis.',
        bullets: [
          'Filtering, merging, aggregating, and reshaping tabular datasets',
          'Inspecting dtypes, missing entries, and summary statistics cleanly',
        ],
        level: 0,
        showProficiency: false,
        icon: 'pandas',
      },
      {
        name: 'NumPy',
        detail: 'Vectorized numerical arrays, statistical metrics, and matrix operations.',
        bullets: [
          'Fast array indexing, broadcasting, and numeric transformations',
          'Computing descriptive stats for exploratory data workflows',
        ],
        level: 0,
        showProficiency: false,
        icon: 'numpy',
      },
      {
        name: 'Jupyter Notebook & EDA',
        detail: 'Reproducible exploratory notebooks documenting patterns and data findings.',
        bullets: [
          'Organized markdown narrative alongside step-by-step analysis cells',
          'Iterative validation of distributions, correlations, and edge cases',
        ],
        level: 0,
        showProficiency: false,
        icon: 'jupyter',
      },
      {
        name: 'Data Cleaning & Wrangling',
        detail: 'Standardizing messy inputs, handling nulls, and checking for outliers.',
        bullets: [
          'Deduplication, type coercion, and consistent column normalization',
          'Preparing clean, analysis-ready tables from real-world CSV data',
        ],
        level: 0,
        showProficiency: false,
        icon: 'dataclean',
      },
    ],
  },
  {
    id: 'backend',
    title: '5. Backend Development & Databases',
    summary:
      'Designing lightweight Node.js and Express APIs, parameterized SQLite persistence, and reliable client-server integrations.',
    icon: 'nodejs',
    items: [
      {
        name: 'Node.js',
        detail: 'Server-side JavaScript/TypeScript runtime powering API routes and tooling.',
        bullets: [
          'Async request handling, environment config, and build scripting',
          'Running Express full-stack servers alongside Vite development',
        ],
        level: 0,
        showProficiency: false,
        icon: 'nodejs',
      },
      {
        name: 'Express.js',
        detail: 'Modular REST API routing, rate limiting, and secure server-side AI proxies.',
        bullets: [
          'Structured CRUD endpoints with input validation and auth guards',
          'Security headers, CORS control, and clean JSON error responses',
        ],
        level: 0,
        showProficiency: false,
        icon: 'express',
      },
      {
        name: 'REST API Integration',
        detail: 'Typed fetch services, live GitHub synchronization, and resilient error recovery.',
        bullets: [
          'Connecting React interfaces to live backend and GitHub REST APIs',
          'Caching, timeout handling, and clear empty/loading UI states',
        ],
        level: 0,
        showProficiency: false,
        icon: 'restapi',
      },
      {
        name: 'SQLite Persistence',
        detail: 'Embedded relational schemas, WAL concurrency, and migration-safe seeding.',
        bullets: [
          'Normalized tables with parameterized queries preventing injection',
          'Persistent CMS content, analytics events, and idempotent migrations',
        ],
        level: 0,
        showProficiency: false,
        icon: 'sqlite',
      },
    ],
  },
  {
    id: 'languages',
    title: '6. Programming Languages',
    summary:
      'Strong typed and dynamic fluency across Python, TypeScript, JavaScript, and relational SQL queries.',
    icon: 'code',
    items: [
      {
        name: 'Python',
        detail: 'Clean scripting, modular logic, data workflows, and automation foundations.',
        bullets: [
          'Readable functions, data structures, and file/CSV automation',
          'Primary language for exploratory data analysis and AI experiments',
        ],
        level: 0,
        showProficiency: false,
        icon: 'python',
      },
      {
        name: 'TypeScript',
        detail: 'Strict static typing across full-stack React frontends and Express backends.',
        bullets: [
          'End-to-end shared interfaces for API payloads and CMS schemas',
          'Catching edge-case null and contract bugs at compile time',
        ],
        level: 0,
        showProficiency: false,
        icon: 'typescript',
      },
      {
        name: 'JavaScript (ES2023+)',
        detail: 'Modern async flows, DOM choreography, and interactive browser applications.',
        bullets: [
          'Promises, async/await, array pipelines, and clean ES modules',
          'Powering interactive UI widgets, games, and animation timelines',
        ],
        level: 0,
        showProficiency: false,
        icon: 'javascript',
      },
      {
        name: 'SQL',
        detail: 'Relational queries, schema design, indexing, and safe parameterized updates.',
        bullets: [
          'Structured SELECT, JOIN, GROUP BY, and upsert persistence queries',
          'Designing clean tables with primary keys and indexed lookups',
        ],
        level: 0,
        showProficiency: false,
        icon: 'sql',
      },
    ],
  },
  {
    id: 'tooling',
    title: '7. Tools & Technologies',
    summary:
      'Modern version control, fast Vite builds, cloud deployments on Vercel, and streamlined day-to-day developer workflows.',
    icon: 'wrench',
    items: [
      {
        name: 'Git',
        detail: 'Version control, focused commits, branching, and safe history management.',
        bullets: [
          'Atomic commits, branch workflows, and clean diff reviews',
          'Reliable change tracking across solo and collaborative repos',
        ],
        level: 0,
        showProficiency: false,
        icon: 'git',
      },
      {
        name: 'GitHub',
        detail: 'Repository organization, project documentation, and live API showcase sync.',
        bullets: [
          'Publishing clean public repositories with clear README notes',
          'Integrating live GitHub profile and repository stats into the portfolio',
        ],
        level: 0,
        showProficiency: false,
        icon: 'github',
      },
      {
        name: 'VS Code',
        detail: 'Productive IDE setup with TypeScript diagnostics, debugging, and extensions.',
        bullets: [
          'Integrated terminal workflows, search/refactor, and inline linting',
          'Rapid iteration across React, Python, and Express workspaces',
        ],
        level: 0,
        showProficiency: false,
        icon: 'vscode',
      },
      {
        name: 'Vercel',
        detail: 'Fast cloud deployments, preview builds, and production web hosting.',
        bullets: [
          'Continuous deployments directly from GitHub repositories',
          'Verifying live responsive builds and environment setup',
        ],
        level: 0,
        showProficiency: false,
        icon: 'vercel',
      },
      {
        name: 'Vite',
        detail: 'Instant dev server startup, bundle splitting, and production optimization.',
        bullets: [
          'Manual chunking and lazy imports for heavy 3D/chart libraries',
          'Optimized asset bundling and clean TypeScript builds',
        ],
        level: 0,
        showProficiency: false,
        icon: 'vite',
      },
    ],
  },
];

export const EDUCATION_TIMELINE: EducationEntry[] = [
  {
    id: 'milestone-ai-chatbots',
    period: 'Current Focus',
    category: 'Focus Area',
    title: 'Applied AI Interfaces & RAG Grounding',
    organization: 'Self-Directed AI Engineering · Applied Labs',
    description:
      'Building conversational AI web assistants backed by server-side Gemini integration, retrieval scoring over curated knowledge bases, and streaming UI feedback.',
    highlights: [
      'Built ai-chatbot and professional-ai-chatbot repositories in TypeScript',
      'Implemented grounded context retrieval to prevent unverified claims',
      'Designed clean conversational threads with copyable responses and starter prompts',
    ],
  },
  {
    id: 'milestone-python-data',
    period: 'Core Track',
    category: 'Focus Area',
    title: 'Python Data Analysis & Jupyter Workflows',
    organization: 'Python, Pandas & NumPy Engineering',
    description:
      'Developing structured exploratory data analysis (EDA) notebooks using Pandas and NumPy—focusing on schema validation, missing-data inspection, and summary reporting.',
    highlights: [
      'Authored reproducible Pandas data-cleaning and aggregation pipelines',
      'Applied vectorized NumPy transforms for tabular metrics',
      'Documented dataset checks and visual inspection steps in Jupyter Notebooks',
    ],
  },
  {
    id: 'milestone-fullstack-vercel',
    period: 'Shipped Work',
    category: 'Milestone',
    title: 'Full-Stack Web Applications & Live Deployments',
    organization: 'GitHub (@realMahnoor) · Vercel',
    description:
      'Designed, coded, and deployed multiple responsive TypeScript and React applications to Vercel—spanning commerce storefronts, a job portal, messaging UI, and browser games.',
    highlights: [
      'Deployed SOLIS-ATELIER, E-commerce-website, jobportal, chrono-void, and ludo-champion',
      'Engineered accessible navigation, responsive layouts, and interactive GSAP/3D motion',
      'Maintained 17+ public repositories demonstrating iterative full-stack growth',
    ],
  },
];

const REPO_META_OVERRIDES: Record<string, Partial<InferredProjectMeta>> = {
  'SOLIS-ATELIER': {
    category: 'Web Applications',
    status: 'Live',
    features: [
      'Editorial brand presentation and responsive architectural product showcase',
      'Clean TypeScript component structure with refined typography and spacing',
      'Production deployment hosted on Vercel with mobile-first responsiveness',
    ],
    challenges:
      'Balancing high-impact editorial aesthetics with fast initial page loads across viewports.',
    solution:
      'Structured modular layout bands and lightweight CSS transitions tuned for responsive screens.',
    learningOutcomes:
      'Strengthened layout precision, design-system consistency, and production Vercel deployment workflows.',
  },
  'E-commerce-website': {
    category: 'Full-Stack Applications',
    status: 'Live',
    features: [
      'Browseable storefront grid with category filtering and item detail views',
      'Stateful shopping cart interactions and responsive mobile navigation',
      'Deployed live on Vercel for end-to-end storefront walkthroughs',
    ],
    challenges:
      'Keeping cart state synchronized cleanly across product views and mobile/desktop breakpoints.',
    solution:
      'Centralized state updates with predictable TypeScript types and clear visual feedback controls.',
    learningOutcomes:
      'Deepened stateful React architecture, e-commerce UX flows, and responsive merchandising design.',
  },
  'E-commerce.': {
    category: 'Web Applications',
    status: 'Live',
    features: [
      'Modern storefront layout with clean product cards and action buttons',
      'Responsive grid system adapting seamlessly from phone to desktop',
      'Live Vercel preview ready for interactive exploration',
    ],
    challenges:
      'Presenting multi-column product catalogs without visual clutter on compact screens.',
    solution:
      'Applied disciplined spacing tokens, consistent card proportions, and clear hierarchy.',
    learningOutcomes:
      'Practiced storefront UI refinement and rapid deployment iteration.',
  },
  'E-commerce': {
    category: 'Full-Stack Applications',
    status: 'Completed',
    features: [
      'Modular TypeScript storefront catalog with product discovery cards',
      'Responsive layout built for both desktop merchandising and mobile browsing',
      'Clean cart interaction patterns and structured component architecture',
    ],
    challenges:
      'Keeping product browsing smooth and structured across varying catalog sizes.',
    solution:
      'Separated product listing components from state helpers for clean scalability.',
    learningOutcomes:
      'Refined e-commerce TypeScript patterns and responsive storefront layout craft.',
  },
  'PromptVision.AI': {
    category: 'AI Projects',
    status: 'Completed',
    features: [
      'AI-powered prompt & visual generation workflow built in TypeScript',
      'Structured prompt controls and responsive preview presentation',
      'Clean modular UI engineered for rapid generative exploration',
    ],
    challenges:
      'Presenting complex generative AI prompt controls in a focused, approachable interface.',
    solution:
      'Paired intuitive prompt actions with clean preview framing and responsive status cues.',
    learningOutcomes:
      'Strengthened generative AI UI ergonomics and TypeScript application architecture.',
  },
  website: {
    category: 'Web Applications',
    status: 'Completed',
    features: [
      'Responsive web application layout with structured section hierarchy',
      'Clean semantic markup and adaptive styling across screen widths',
      'Maintainable repository structure ready for rapid deployment',
    ],
    challenges:
      'Ensuring crisp visual balance and readability across mobile, tablet, and desktop breakpoints.',
    solution:
      'Used consistent spacing, clean typography, and flexible grid containers.',
    learningOutcomes:
      'Reinforced foundational web engineering, layout rhythm, and responsive UI delivery.',
  },
  'software-code': {
    category: 'Web Applications',
    status: 'Completed',
    features: [
      'Cleanly structured software utility and web engineering source modules',
      'Modular layout focused on readability and practical implementation',
      'Maintained on GitHub with clear repository organization',
    ],
    challenges:
      'Organizing reusable code modules so functionality remains easy to extend.',
    solution:
      'Adopted clear naming conventions and decoupled component responsibilities.',
    learningOutcomes:
      'Practiced clean code organization and iterative repository maintenance.',
  },
  'premium-store': {
    category: 'Web Applications',
    status: 'Completed',
    features: [
      'Curated boutique storefront highlighting new arrivals and featured items',
      'Editorial product presentation with clean spacing and responsive cards',
      'Lightweight interactive storefront navigation',
    ],
    challenges:
      'Delivering a refined luxury retail atmosphere with minimal visual noise.',
    solution:
      'Focused on generous negative space, crisp hierarchy, and clear item callouts.',
    learningOutcomes:
      'Explored high-craft storefront presentation and minimalist retail UX.',
  },
  'professional-job-portal.': {
    category: 'Full-Stack Applications',
    status: 'Completed',
    features: [
      'Structured recruitment portal displaying curated job opportunities in TypeScript',
      'Role categorization, clean listing cards, and responsive search-ready layout',
      'Modular full-stack-ready architecture built for candidate discovery',
    ],
    challenges:
      'Balancing dense role metadata with clean readability across desktop and mobile views.',
    solution:
      'Structured crisp badge taxonomy and scannable card spacing for effortless role comparison.',
    learningOutcomes:
      'Advanced full-stack TypeScript portal architecture and recruitment UI design.',
  },
  'ai-chatbot': {
    category: 'AI Projects',
    status: 'Completed',
    features: [
      'Conversational prompt-and-response chat interface built in TypeScript',
      'Structured message threading with clear user and assistant visual distinction',
      'Accessible keyboard submission and responsive chat viewport layout',
    ],
    challenges:
      'Maintaining smooth scroll behavior and readable message formatting during long conversations.',
    solution:
      'Built clean message container semantics with predictable state management and input ergonomics.',
    learningOutcomes:
      'Established foundational patterns for conversational AI interfaces and prompt interaction flows.',
  },
  'professional-ai-chatbot': {
    category: 'AI Projects',
    status: 'Completed',
    features: [
      'Polished conversational AI assistant UI focused on professional clarity',
      'Responsive message layout, suggested prompts, and clean error states',
      'Modular TypeScript architecture ready for API-backed LLM integration',
    ],
    challenges:
      'Designing a trustworthy assistant interface that feels clear and distraction-free.',
    solution:
      'Paired restrained typography with clean message bubbles, status cues, and accessible controls.',
    learningOutcomes:
      'Refined AI UX conventions, prompt ergonomics, and reusable chat component structure.',
  },
  pandas: {
    category: 'Data Analysis',
    status: 'Completed',
    features: [
      'Jupyter Notebook workflows for exploratory data analysis (EDA) with Pandas',
      'Structured column inspection, null-value checks, and DataFrame transformations',
      'Reproducible Python data summaries built for clarity and verification',
    ],
    challenges:
      'Handling inconsistent column names and missing values reliably before aggregation.',
    solution:
      'Standardized cleaning steps at the top of each notebook to verify schema and dtypes early.',
    learningOutcomes:
      'Built strong habits in Python DataFrame manipulation, EDA hygiene, and tabular analysis.',
  },
  jobportal: {
    category: 'Full-Stack Applications',
    status: 'Live',
    features: [
      'Job discovery interface with structured role cards and search-friendly layout',
      'Responsive portal views tailored for candidates and hiring listings',
      'Live Vercel deployment demonstrating real-world recruitment workflows',
    ],
    challenges:
      'Organizing dense job metadata (title, company, location, role type) into scannable cards.',
    solution:
      'Designed clear metadata badges and balanced card spacing for fast visual scanning.',
    learningOutcomes:
      'Improved structured data presentation and multi-view React application design.',
  },
  watsapp: {
    category: 'Web Applications',
    status: 'Completed',
    features: [
      'Real-time-style messaging layout with conversation list and chat pane',
      'Responsive split-panel design adapting gracefully to smaller screens',
      'Clean message bubbles, timestamps, and interactive composer controls',
    ],
    challenges:
      'Coordinating two-pane chat navigation cleanly between desktop sidebars and mobile viewports.',
    solution:
      'Built clean conditional pane focus and structured scroll containers for messages.',
    learningOutcomes:
      'Practiced complex messaging UI state and responsive split-view layouts.',
  },
  'chrono-void': {
    category: 'Experimental Projects',
    status: 'Live',
    features: [
      'Interactive futuristic web experience deployed live on Vercel',
      'Custom dark visual atmosphere paired with motion-driven interactions',
      'Responsive layout engineered with TypeScript and modern styling',
    ],
    challenges:
      'Delivering rich atmospheric visuals without sacrificing interactive responsiveness.',
    solution:
      'Scoped motion effects carefully and structured clean component boundaries.',
    learningOutcomes:
      'Explored creative frontend storytelling and interactive visual pacing.',
  },
  'ludo-champion': {
    category: 'Experimental Projects',
    status: 'Live',
    features: [
      'Interactive browser-based Ludo game board and turn mechanics',
      'Playable live on Vercel with responsive controls and clear board state',
      'Turn-based logic implemented cleanly in TypeScript',
    ],
    challenges:
      'Modeling multi-player board state, dice turns, and token movement rules cleanly.',
    solution:
      'Separated pure game-rule state transitions from board rendering components.',
    learningOutcomes:
      'Strengthened algorithmic state modeling and interactive browser game architecture.',
  },
  'highway-hero': {
    category: 'Experimental Projects',
    status: 'Completed',
    features: [
      'Browser-based arcade driving / lane-navigation game mechanics',
      'Real-time score tracking and responsive keyboard/touch controls',
      'Modular render and collision loop structure',
    ],
    challenges:
      'Keeping frame updates smooth and collision checks predictable across frame rates.',
    solution:
      'Used clean animation frame timing and bounded state updates.',
    learningOutcomes:
      'Practiced real-time game loops, collision logic, and responsive input handling.',
  },
};

export function inferProjectMeta(
  repoName: string,
  language: string,
  liveUrl: string
): InferredProjectMeta {
  const override = REPO_META_OVERRIDES[repoName];
  if (override) {
    return {
      category: override.category || 'Web Applications',
      status: override.status || (liveUrl ? 'Live' : 'Completed'),
      features: override.features || [
        `Modular ${language || 'software'} repository architecture`,
        'Clean documentation and version-controlled source code on GitHub',
      ],
      challenges:
        override.challenges ||
        'Structuring maintainable logic and clean interfaces for reliable iteration.',
      solution:
        override.solution ||
        'Organized modules with clear responsibilities and predictable data flow.',
      learningOutcomes:
        override.learningOutcomes ||
        'Strengthened practical engineering and end-to-end project delivery.',
    };
  }

  const lowerName = repoName.toLowerCase();
  const lowerLang = language.toLowerCase();

  let category: ProjectCategory = 'Web Applications';
  if (
    lowerName.includes('ai') ||
    lowerName.includes('bot') ||
    lowerName.includes('rag') ||
    lowerName.includes('prompt')
  ) {
    category = 'AI Projects';
  } else if (
    lowerLang.includes('jupyter') ||
    lowerName.includes('pandas') ||
    lowerName.includes('data') ||
    lowerName.includes('eda')
  ) {
    category = 'Data Analysis';
  } else if (lowerLang === 'python') {
    category = 'Python Projects';
  } else if (
    lowerName.includes('commerce') ||
    lowerName.includes('portal') ||
    lowerName.includes('full')
  ) {
    category = 'Full-Stack Applications';
  } else if (
    lowerName.includes('game') ||
    lowerName.includes('ludo') ||
    lowerName.includes('hero') ||
    lowerName.includes('void')
  ) {
    category = 'Experimental Projects';
  }

  const status: ProjectStatus = liveUrl ? 'Live' : 'Completed';

  return {
    category,
    status,
    features: [
      `Built with ${language || 'modern web technologies'} in a clean repository layout`,
      liveUrl
        ? 'Deployed as an accessible live web preview'
        : 'Source code documented and maintained on GitHub',
      'Responsive design and clear modular code organization',
    ],
    challenges: `Designing a clean, dependable implementation for ${repoName} using ${language || 'modern tooling'}.`,
    solution:
      'Separated core logic from presentation layers and verified key edge cases before publishing.',
    learningOutcomes: `Expanded practical proficiency in ${language || 'software engineering'} and repository shipping.`,
  };
}
