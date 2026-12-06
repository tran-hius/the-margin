import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ArticleContent, slugifyHeading } from '../components/common/ArticleContent';

describe('ArticleContent', () => {
  it('slugifies headings cleanly', () => {
    expect(slugifyHeading('Swiss Grid & Typography')).toBe(
      'swiss-grid-typography',
    );
  });

  it('renders headings with anchor IDs and code blocks with copy button', () => {
    const md = `## Architecture Overview\n\nParagraph text.\n\n\`\`\`ts\nconst x = 1;\n\`\`\``;
    render(<ArticleContent content={md} />);

    const heading = screen.getByRole('heading', {
      name: 'Architecture Overview',
    });
    expect(heading).toHaveAttribute('id', 'architecture-overview');
    expect(screen.getByTitle('Copy code')).toBeInTheDocument();
  });
});
