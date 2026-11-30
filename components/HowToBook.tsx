'use client';

import { CheckCircle2, FileText, MessageCircle, Send } from 'lucide-react';
import { Card, CardBody, CardText, CardTitle, Container, Section, SectionHeader } from '@/components/design-system';
import { useHomeCopy } from '@/components/home/useHomeCopy';

export default function HowToBook() {
  const { c } = useHomeCopy();
  const icons = [MessageCircle, FileText, CheckCircle2, Send];

  return (
    <Section aria-label={c.steps.title}>
      <Container>
        <SectionHeader title={c.steps.title} align="center" />
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-4">
          {c.steps.items.map((item, i) => {
            const Icon = icons[i];
            return (
              <Card key={item.title} className="h-full">
                <CardBody>
                  <span className="flex h-11 w-11 items-center justify-center rounded-[var(--radius-sm)] bg-[var(--brand-primary)] text-[var(--brand-on-primary)]">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <CardTitle className="mt-5">{item.title}</CardTitle>
                  <CardText className="mt-2">{item.body}</CardText>
                </CardBody>
              </Card>
            );
          })}
        </div>
      </Container>
    </Section>
  );
}
