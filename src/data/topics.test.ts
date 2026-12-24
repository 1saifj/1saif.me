import { describe, expect, it } from 'vitest'
import { publishedBlogs } from './blogs'
import { inTopic, topicPosts, topics } from './topics'

describe('topics', () => {
  it('has at least three posts in each, so no topic page is thin', () => {
    for (const topic of topics) expect(topicPosts(topic).length, topic.slug).toBeGreaterThanOrEqual(3)
  })

  it('covers the posts, apart from the ones about work in general', () => {
    const left = publishedBlogs.filter(post => !topics.some(topic => inTopic(post, topic))).map(post => post.title)

    expect(left).toEqual(['Being Good at Code Isn\'t Enough'])
  })
})
