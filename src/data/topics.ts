import type { BlogPost } from '../schemas/blogSchema'
import { publishedBlogs } from './blogs'

type TopicText = { name: string; intro: string }

export type Topic = { slug: string; tags: string[]; en: TopicText; ar: TopicText }

// The topics on /blog. Each has its own page at /blog/topic/<slug>, and needs at least three posts.
// scripts/generate-sitemap.cjs reads the slugs from this file.
export const topics: Topic[] = [
  {
    slug: 'go',
    tags: ['golang'],
    // Not "Go" alone: search tools read a link with only that word as "click here".
    en: { name: 'Go (Golang)', intro: 'Go in production: retries, rate limits, tracing, small interfaces, and jobs that must run only once.' },
    ar: { name: 'لغة Go', intro: 'لغة Go في بيئة الإنتاج: إعادة المحاولة، وتحديد معدل الطلبات، والتتبّع، والواجهات الصغيرة، والمهام التي يجب أن تعمل مرة واحدة فقط.' },
  },
  {
    slug: 'postgresql',
    tags: ['postgresql', 'database'],
    en: { name: 'PostgreSQL and databases', intro: 'Transactions, locks, migrations, and what a database does when things go wrong.' },
    ar: { name: 'PostgreSQL وقواعد البيانات', intro: 'المعاملات والأقفال وعمليات الترحيل، وما تفعله قاعدة البيانات حين يحدث خطأ.' },
  },
  {
    slug: 'backend',
    tags: ['backend', 'api', 'api-management', 'system-design'],
    en: { name: 'Backend and APIs', intro: 'What an API needs once real people use it: idempotency keys, clear errors, load tests, and logs you can follow.' },
    ar: { name: 'الأنظمة الخلفية وواجهات API', intro: 'ما تحتاجه واجهة API حين يستخدمها الناس فعلاً: مفاتيح Idempotency، وأخطاء واضحة، واختبارات حمل، وسجلات يمكن تتبّعها.' },
  },
  {
    slug: 'devops',
    tags: ['devops', 'docker', 'ci-cd', 'linux'],
    en: { name: 'DevOps', intro: 'Small servers, containers, pipelines, and a VPN gateway that was running on luck.' },
    ar: { name: 'الخوادم والنشر', intro: 'خوادم صغيرة، وحاويات، وخطوط نشر، وبوابة VPN كانت تعمل بالحظ.' },
  },
  {
    slug: 'git',
    tags: ['git', 'version-control', 'developer-tools'],
    en: { name: 'Git and tools', intro: 'What to type when a branch goes wrong, and how I keep my coding agent fast.' },
    ar: { name: 'Git والأدوات', intro: 'ماذا تكتب حين يسوء وضع الفرع، وكيف أُبقي وكيل البرمجة سريعاً.' },
  },
  {
    slug: 'flutter',
    tags: ['flutter', 'react'],
    en: { name: 'Flutter and React', intro: 'State, isolates and cancelled requests: keeping an interface smooth.' },
    ar: { name: 'Flutter وReact', intro: 'الحالة، والـ isolates، والطلبات الملغاة: كيف تبقى الواجهة سلسة.' },
  },
]

export const inTopic = (post: BlogPost, topic: Topic) => post.tags.some(tag => topic.tags.includes(tag))

export const topicPosts = (topic?: Topic) => topic ? publishedBlogs.filter(post => inTopic(post, topic)) : publishedBlogs
