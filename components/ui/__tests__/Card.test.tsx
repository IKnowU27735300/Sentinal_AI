import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '../Card';

describe('Card', () => {
  it('renders children correctly', () => {
    render(<Card>Card content</Card>);
    expect(screen.getByText('Card content')).toBeInTheDocument();
  });

  it('applies variant classes correctly', () => {
    const { rerender, container } = render(<Card variant="default">Default</Card>);
    const cardEl = container.firstChild as HTMLElement;
    expect(cardEl).toHaveClass('bg-gray-800');
    expect(cardEl).toHaveClass('border-gray-700');

    rerender(<Card variant="elevated">Elevated</Card>);
    const elevatedEl = container.firstChild as HTMLElement;
    expect(elevatedEl).toHaveClass('shadow-xl');

    rerender(<Card variant="outlined">Outlined</Card>);
    const outlinedEl = container.firstChild as HTMLElement;
    expect(outlinedEl).toHaveClass('bg-gray-900/50');
    expect(outlinedEl).toHaveClass('border-gray-600');
  });

  it('applies padding classes correctly', () => {
    const { rerender, container } = render(<Card padding="none">No padding</Card>);
    const noneEl = container.firstChild as HTMLElement;
    expect(noneEl).not.toHaveClass('p-4');
    expect(noneEl).not.toHaveClass('p-6');
    expect(noneEl).not.toHaveClass('p-8');

    rerender(<Card padding="sm">Small padding</Card>);
    const smEl = container.firstChild as HTMLElement;
    expect(smEl).toHaveClass('p-4');

    rerender(<Card padding="md">Medium padding</Card>);
    const mdEl = container.firstChild as HTMLElement;
    expect(mdEl).toHaveClass('p-6');

    rerender(<Card padding="lg">Large padding</Card>);
    const lgEl = container.firstChild as HTMLElement;
    expect(lgEl).toHaveClass('p-8');
  });

  it('forwards ref correctly', () => {
    const ref = vi.fn();
    render(<Card ref={ref}>Ref test</Card>);
    expect(ref).toHaveBeenCalledWith(expect.any(HTMLElement));
  });
});

describe('Card sub-components', () => {
  it('CardHeader renders correctly', () => {
    render(
      <Card>
        <CardHeader>Header content</CardHeader>
      </Card>
    );
    expect(screen.getByText('Header content')).toBeInTheDocument();
  });

  it('CardTitle renders correctly', () => {
    render(
      <Card>
        <CardContent>
          <CardTitle>Card Title</CardTitle>
        </CardContent>
      </Card>
    );
    expect(screen.getByText('Card Title')).toHaveClass('text-lg', 'font-bold', 'text-white');
  });

  it('CardDescription renders correctly', () => {
    render(
      <Card>
        <CardContent>
          <CardDescription>Card description</CardDescription>
        </CardContent>
      </Card>
    );
    expect(screen.getByText('Card description')).toHaveClass('text-xs', 'text-gray-400');
  });

  it('CardContent renders correctly', () => {
    render(
      <Card>
        <CardContent>Content area</CardContent>
      </Card>
    );
    expect(screen.getByText('Content area')).toBeInTheDocument();
  });

  it('CardFooter renders correctly', () => {
    const { container } = render(
      <Card>
        <CardFooter>Footer content</CardFooter>
      </Card>
    );
    expect(screen.getByText('Footer content')).toBeInTheDocument();
    const footerEl = container.querySelector('[class*="border-t"]');
    expect(footerEl).toBeInTheDocument();
    expect(footerEl).toHaveClass('border-t');
    expect(footerEl).toHaveClass('border-gray-700/50');
  });
});