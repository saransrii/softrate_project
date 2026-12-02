const POST_STATUS = {
  DRAFT: 'draft',
  SCHEDULED: 'scheduled',
  PUBLISHED: 'published'
};

const USER_ROLES = {
  ADMIN: 'admin',
  EDITOR: 'editor'
};

const INITIAL_CATEGORIES = [
  {
    name: 'Software Development',
    slug: 'software-development',
    description: 'Architecture patterns, clean code practices, testing, and modern software engineering.',
    accentColor: '#0067FF',
    displayOrder: 1
  },
  {
    name: 'Artificial Intelligence & Machine Learning',
    slug: 'artificial-intelligence-machine-learning',
    description: 'Applied machine learning, LLMs, generative AI systems, and MLOps engineering.',
    accentColor: '#7C3AED',
    displayOrder: 2
  },
  {
    name: 'Web and Mobile App Development',
    slug: 'web-and-mobile-app-development',
    description: 'Frontend frameworks, cross-platform mobile apps, performance, and UX engineering.',
    accentColor: '#0EA5E9',
    displayOrder: 3
  },
  {
    name: 'Technology & Innovation',
    slug: 'technology-and-innovation',
    description: 'Emerging platforms, developer productivity, edge computing, and R&D breakthroughs.',
    accentColor: '#059669',
    displayOrder: 4
  },
  {
    name: 'Cybersecurity',
    slug: 'cybersecurity',
    description: 'Zero-trust security, application hardening, threat modeling, and compliance.',
    accentColor: '#DC2626',
    displayOrder: 5
  },
  {
    name: 'Cloud Computing',
    slug: 'cloud-computing',
    description: 'Distributed infrastructure, Kubernetes, serverless workloads, and FinOps.',
    accentColor: '#D97706',
    displayOrder: 6
  },
  {
    name: 'Industry Insights',
    slug: 'industry-insights',
    description: 'Enterprise transformation, engineering leadership, and technology market trends.',
    accentColor: '#0F766E',
    displayOrder: 7
  }
];

module.exports = {
  POST_STATUS,
  USER_ROLES,
  INITIAL_CATEGORIES
};
