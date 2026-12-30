import React from 'react';
import { Link } from '@/lib/router-compat';
import { m } from 'framer-motion';
import { Calendar, ArrowRight, Search } from 'lucide-react';
import { Section } from '@/components/Section';
import { FadeIn } from '@/components/Animations';
import { BLOG_CONTENT } from './BlogPost';
import { BLOG_POSTS, BLOG_TOPICS } from '@/data/blog-posts';
import type { BlogTopic } from '@/data/blog-posts';
import { extractBlogText, matchesBlogQuery } from '@/lib/blog-search';


const containerVariants = {
  hidden: {
    opacity: 0
  },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.15,
      delayChildren: 0.2
    }
  }
};
const cardVariants = {
  hidden: {
    opacity: 0,
    y: 30
  },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.6,
      ease: "easeOut" as const
    }
  }
};
type BlogFilter = 'Alles' | BlogTopic;
const BLOG_FILTERS: BlogFilter[] = ['Alles', ...BLOG_TOPICS];
const BLOG_SEARCH_TEXT = new Map(BLOG_POSTS.map(post => [post.slug, [
  post.title,
  post.seoTitle ?? '',
  post.excerpt,
  post.topics.join(' '),
  extractBlogText(BLOG_CONTENT[post.slug]?.content)
].join(' ')]));

const Blog: React.FC = () => {
  const [query, setQuery] = React.useState('');
  const [activeTopic, setActiveTopic] = React.useState<BlogFilter>('Alles');
  const filteredPosts = BLOG_POSTS.filter(post => {
    const matchesTopic = activeTopic === 'Alles' || post.topics.includes(activeTopic);
    return matchesTopic && matchesBlogQuery(BLOG_SEARCH_TEXT.get(post.slug) ?? '', query);
  });

  return <div className="min-h-screen">
      {/* Hero Section */}
      <Section className="bg-muted/30 pt-12 md:pt-20 pb-10 md:pb-12">
        <div className="max-w-3xl mx-auto text-center">
          <FadeIn>
            <h1 className="font-serif text-3xl md:text-4xl lg:text-5xl text-foreground mb-3">
              Blog
            </h1>
          </FadeIn>
          <FadeIn delay={0.1}>
            <div className="mt-6 md:mt-8">
              <label htmlFor="blog-search" className="sr-only">Waar ben je naar op zoek?</label>
              <div className="relative">
                <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" />
                <input
                  id="blog-search"
                  type="search"
                  value={query}
                  onChange={event => setQuery(event.target.value)}
                  placeholder="Waar ben je naar op zoek?"
                  className="w-full rounded-md border border-border bg-card py-3.5 pl-12 pr-4 text-foreground outline-hidden transition-colors placeholder:text-muted-foreground focus:border-primary focus:ring-3 focus:ring-primary/20"
                />
              </div>
              <div className="mt-4 flex flex-wrap justify-center gap-2" role="group" aria-label="Filter blogs op onderwerp">
                {BLOG_FILTERS.map(filter => <button
                  key={filter}
                  type="button"
                  aria-pressed={activeTopic === filter}
                  onClick={() => setActiveTopic(filter)}
                  className={`rounded-md border px-3 py-2 text-xs md:text-sm transition-colors ${activeTopic === filter ? 'border-primary bg-primary text-primary-foreground' : 'border-border/60 bg-card text-muted-foreground hover:border-primary/40 hover:text-foreground'}`}
                >
                  {filter}
                </button>)}
              </div>
            </div>
          </FadeIn>
        </div>
      </Section>

      {/* Blog Posts Grid */}
      <Section className="py-10 md:py-12">
        {filteredPosts.length > 0 ? <m.div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8" variants={containerVariants} initial="hidden" animate="visible">
          {filteredPosts.map(post => <m.article key={post.id} variants={cardVariants} className="group h-full">
              <Link to={`/blog/${post.slug}`} className="block h-full">
                <div className="bg-card rounded-xl overflow-hidden border border-border/50 h-full flex flex-col">
                  {/* Image */}
                  <div className="relative h-60 overflow-hidden">
                    <m.img loading="lazy" decoding="async" src={post.image} alt={post.imageAlt ?? post.title} width={post.imageWidth} height={post.imageHeight} className={`w-full h-full object-cover ${post.imagePosition ?? 'object-top'}`} whileHover={{
                  scale: 1.05
                }} transition={{
                  duration: 0.6,
                  ease: "easeOut"
                }} />
                  </div>

                  {/* Content */}
                  <div className="p-5 flex flex-col flex-grow">
                    {/* Meta */}
                    <div className="flex items-center gap-3 text-muted-foreground text-xs mb-2">
                      <span className="flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5" />
                        {post.date}
                      </span>
                    </div>

                    {/* Title */}
                    <h2 className="font-serif text-lg text-foreground mb-2 group-hover:text-primary transition-colors duration-300 line-clamp-2">
                      {post.title}
                    </h2>

                    {/* Excerpt */}
                    <p className="text-muted-foreground text-sm leading-relaxed flex-grow line-clamp-3">
                      {post.excerpt}
                    </p>

                    {/* Read More */}
                    <div className="flex items-center gap-2 text-primary font-medium text-sm mt-3 pt-3 border-t border-border/30">
                      <span>Lees meer</span>
                      <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform duration-300" />
                    </div>
                  </div>
                </div>
              </Link>
            </m.article>)}
        </m.div> : <m.div className="rounded-xl border border-border/50 bg-card p-8 text-center text-muted-foreground" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
          Ik heb hier nog geen blog over gevonden. Probeer een ander woord of bekijk alle blogs.
        </m.div>}
      </Section>
    </div>;
};
export default Blog;