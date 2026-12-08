import type { APIRoute } from 'astro';
import { excerpt, getSortedPosts, isoDate, plainText } from '../lib/posts';

export const GET: APIRoute = async () => {
  const posts = await getSortedPosts();
  const index = posts.map((post) => ({
    title: post.data.title,
    description: excerpt(post, 180),
    categories: post.data.categories,
    tags: post.data.tags,
    date: isoDate(post.data.date),
    url: `/posts/${post.id}/`,
    text: plainText(post),
  }));

  return new Response(JSON.stringify(index), {
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'public, max-age=300',
    },
  });
};
