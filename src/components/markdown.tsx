import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { cn } from '@/lib/utils';

/** Safe Markdown: raw HTML is not rendered, and unsafe URL schemes are stripped by react-markdown. */
export function Markdown({
  children,
  size = 'md',
  className,
}: {
  children: string;
  size?: 'sm' | 'md';
  className?: string;
}) {
  return (
    <div className={cn('entry-prose', className)} data-size={size}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          a: ({ href, children: linkChildren }) => (
            <a href={href} target="_blank" rel="noopener noreferrer nofollow">
              {linkChildren}
            </a>
          ),
        }}
      >
        {children}
      </ReactMarkdown>
    </div>
  );
}
