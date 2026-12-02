'use client';

import { Container, Section, SectionHeader, StepList } from '@/components/design-system';
import { useHomeCopy } from '@/components/home/useHomeCopy';

export default function HowToBook() {
  const { c } = useHomeCopy();

  return (
    <Section aria-label={c.steps.title}>
      <Container>
        <SectionHeader title={c.steps.title} align="center" />
        <StepList steps={c.steps.items} ariaLabel={c.steps.title} />
      </Container>
    </Section>
  );
}
