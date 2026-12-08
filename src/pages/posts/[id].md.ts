import type { APIRoute, GetStaticPaths } from 'astro';
import { getSortedPosts, markdownDocument, type Post } from '../../lib/posts';

export const getStaticPaths: GetStaticPaths = async () => {
  const posts = await getSortedPosts();
  return posts.map((post) => ({
    params: { id: post.id },
    props: { post },
  }));
};

export const GET: APIRoute = ({ props }) => {
  const post = props.post as Post;
  return new Response(markdownDocument(post), {
    headers: {
      'Content-Type': 'text/markdown; charset=utf-8',
      'Content-Disposition': `attachment; filename="${post.id}.md"`,
    },
  });
};
