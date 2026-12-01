'use client';

import { useState, useRef, useEffect } from 'react';
import { X, ChevronDown, Plus, Minus, Calendar } from 'lucide-react';
import gsap from 'gsap';
import { useLanguage } from '@/contexts/LanguageContext';
import { safaris } from '@/lib/tours-data';
import { prefersReducedMotion } from '@/lib/animation-utils';
import { Button } from '@/components/ui/Button';

interface BookingOverlayProps {
  isOpen: boolean;
  onClose: () => void;
  onBook: (data: BookingData) => void;
}

interface BookingData {
  destination: string;
  adults: number;
  children: number;
  childrenAges: number[];
  arrivalDate: string;
  departureDate: string;
}

interface Child {
  id: string;
  age: number;
}

const destinations = [
  { value: 'maasai-mara', label: 'Maasai Mara Safari' },
  { value: 'amboseli', label: 'Amboseli Safari' },
  { value: 'tsavo', label: 'Tsavo Safari' },
  { value: 'samburu', label: 'Samburu Safari' },
  { value: 'wildlife', label: 'Wildlife Experience' },
  { value: 'beach-safari', label: 'Beach & Safari' },
  { value: 'lodge', label: 'Luxury Lodge Stay' },
  { value: 'custom', label: 'Custom Safari' },
];

const childAges = Array.from({ length: 16 }, (_, i) => i + 1); // 1-16 years

export default function BookingOverlay({
  isOpen,
  onClose,
  onBook,
}: BookingOverlayProps) {
  const { t } = useLanguage();
  const overlayRef = useRef<HTMLDivElement>(null);
  const formRef = useRef<HTMLDivElement>(null);

  const [destination, setDestination] = useState('');
  const [showDestinationMenu, setShowDestinationMenu] = useState(false);
  const [adults, setAdults] = useState(2);
  const [children, setChildren] = useState(0);
  const [childrenList, setChildrenList] = useState<Child[]>([]);
  const [arrivalDate, setArrivalDate] = useState('');
  const [departureDate, setDepartureDate] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Animate in/out
  useEffect(() => {
    if (!formRef.current) return;

    if (isOpen) {
      gsap.fromTo(
        formRef.current,
        { opacity: 0, y: 30 },
        { opacity: 1, y: 0, duration: 0.6, ease: 'power3.out' }
      );
    }
  }, [isOpen]);

  // Handle children count change
  useEffect(() => {
    setChildrenList(prev => {
      const next = prev.slice(0, children);
      while (next.length < children) {
        next.push({
          id: `child-${Date.now()}-${next.length}`,
          age: 5,
        });
      }
      return next.length === prev.length ? prev : next;
    });
  }, [children]);

  // Close on Escape
  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  const handleAddChild = () => {
    setChildren(c => c + 1);
  };

  const handleRemoveChild = () => {
    if (children > 0) {
      setChildren(c => c - 1);
    }
  };

  const updateChildAge = (id: string, age: number) => {
    setChildrenList(list =>
      list.map(child =>
        child.id === id ? { ...child, age } : child
      )
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Validation
    if (!destination || !arrivalDate || !departureDate) {
      alert('Please fill in all required fields');
      return;
    }

    setIsSubmitting(true);

    const bookingData: BookingData = {
      destination,
      adults,
      children,
      childrenAges: childrenList.map(c => c.age),
      arrivalDate,
      departureDate,
    };

    // Call onBook
    onBook(bookingData);

    // Close after brief delay
    setTimeout(() => {
      onClose();
      setIsSubmitting(false);
    }, 1000);
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 bg-black/60 z-40 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        ref={formRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="booking-overlay-title"
        className="bg-white rounded-3xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="sticky top-0 bg-white border-b border-border px-6 sm:px-8 py-6 flex items-center justify-between">
          <div>
            <h2 id="booking-overlay-title" className="font-sans font-semibold text-2xl sm:text-3xl text-foreground">
              {t.bookingOverlay.title}
            </h2>
            <p className="font-sans text-sm text-foreground mt-1">
              {t.bookingOverlay.subtitle}
            </p>
          </div>
          <button
            onClick={onClose}
            aria-label="Close"
            className="p-2 hover:bg-surface rounded-full transition-colors"
          >
            <X className="w-5 h-5 text-muted-foreground" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 sm:p-8 space-y-8">
          {/* Where? */}
          <div>
            <label className="block font-sans font-semibold text-lg text-foreground mb-2">
              {t.bookingOverlay.whereStep}
            </label>
            <p className="font-sans text-sm text-foreground mb-4">
              {t.bookingOverlay.whereDesc}
            </p>
            <div className="relative">
              <button
                type="button"
                onClick={() => setShowDestinationMenu(!showDestinationMenu)}
                className="w-full px-4 py-3 bg-surface border border-border rounded-xl font-sans text-foreground font-medium flex items-center justify-between hover:border-foreground transition-colors"
              >
                <span>{destination || t.bookingOverlay.selectDest}</span>
                <ChevronDown className={`w-4 h-4 text-muted-foreground transition-transform ${showDestinationMenu ? 'rotate-180' : ''}`} />
              </button>

              {showDestinationMenu && (
                <div className="absolute top-full left-0 right-0 mt-2 bg-white border border-border rounded-xl shadow-lg overflow-y-auto max-h-64 z-10">
                  {destinations.map(d => (
                    <button
                      key={d.value}
                      type="button"
                      onClick={() => {
                        setDestination(d.label);
                        setShowDestinationMenu(false);
                      }}
                      className="w-full text-left px-4 py-3 hover:bg-surface font-sans text-foreground transition-colors border-b border-border last:border-0"
                    >
                      {d.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* How many people & Kids */}
          <div className="grid sm:grid-cols-2 gap-8">
            {/* Adults & Children */}
            <div>
              <label className="block font-sans font-semibold text-lg text-foreground mb-2">
                {t.bookingOverlay.peopleStep}
              </label>
              <p className="font-sans text-sm text-foreground mb-4">
                {t.bookingOverlay.peopleDesc}
              </p>
              <div className="space-y-4">
                {/* Adults */}
                <div className="flex items-center justify-between bg-surface rounded-xl p-4 border border-border">
                  <span className="font-sans font-medium text-foreground">{t.bookingOverlay.adultsLabel}</span>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => setAdults(a => Math.max(1, a - 1))}
                      className="p-1 hover:bg-white rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                    >
                      <Minus className="w-4 h-4 text-foreground" />
                    </button>
                    <span className="font-sans font-semibold text-lg text-foreground w-8 text-center">
                      {adults}
                    </span>
                    <button
                      type="button"
                      onClick={() => setAdults(a => a + 1)}
                      className="p-1 hover:bg-white rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                    >
                      <Plus className="w-4 h-4 text-foreground" />
                    </button>
                  </div>
                </div>

                {/* Children */}
                <div className="flex items-center justify-between bg-surface rounded-xl p-4 border border-border">
                  <span className="font-sans font-medium text-foreground">{t.bookingOverlay.childrenLabel}</span>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={handleRemoveChild}
                      className="p-1 hover:bg-white rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                    >
                      <Minus className="w-4 h-4 text-foreground" />
                    </button>
                    <span className="font-sans font-semibold text-lg text-foreground w-8 text-center">
                      {children}
                    </span>
                    <button
                      type="button"
                      onClick={handleAddChild}
                      className="p-1 hover:bg-white rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                    >
                      <Plus className="w-4 h-4 text-foreground" />
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Kids Ages */}
            {children > 0 && (
              <div>
                <label className="block font-sans font-semibold text-lg text-foreground mb-2">
                  {t.bookingOverlay.kidsStep}
                </label>
                <p className="font-sans text-sm text-foreground mb-4">
                  {t.bookingOverlay.kidsDesc}
                </p>
                <div className="space-y-3 max-h-48 overflow-y-auto">
                  {childrenList.map((child, idx) => (
                    <div key={child.id} className="flex items-center gap-3">
                      <span className="font-sans text-sm font-medium text-foreground w-16">
                        {t.bookingOverlay.childIndexLabel} {idx + 1}:
                      </span>
                      <select
                        value={child.age}
                        onChange={e =>
                          updateChildAge(child.id, parseInt(e.target.value))
                        }
                        className="flex-1 px-3 py-2 bg-surface border border-border rounded-lg font-sans text-sm text-foreground focus:border-foreground focus:outline-none"
                      >
                        {childAges.map(age => (
                          <option key={age} value={age}>
                            {age} {t.bookingOverlay.years}{age !== 1 ? 's' : ''}
                          </option>
                        ))}
                      </select>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Dates */}
          <div className="grid sm:grid-cols-2 gap-8">
            <div>
              <label className="block font-sans font-semibold text-lg text-foreground mb-2">
                {t.bookingOverlay.whenStep}
              </label>
              <p className="font-sans text-sm text-foreground mb-4">
                {t.bookingOverlay.whenDesc}
              </p>
              <div className="relative">
                <input
                  type="date"
                  value={arrivalDate}
                  onChange={e => setArrivalDate(e.target.value)}
                  className="w-full px-4 py-3 bg-surface border border-border rounded-xl font-sans text-foreground font-medium focus:border-foreground focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block font-sans font-semibold text-lg text-foreground mb-2">
                {t.bookingOverlay.departureStep}
              </label>
              <p className="font-sans text-sm text-foreground mb-4">
                {t.bookingOverlay.departureDesc}
              </p>
              <div className="relative">
                <input
                  type="date"
                  value={departureDate}
                  onChange={e => setDepartureDate(e.target.value)}
                  className="w-full px-4 py-3 bg-surface border border-border rounded-xl font-sans text-foreground font-medium focus:border-foreground focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* CTA */}
          <div className="flex gap-4 pt-4">
            <Button
              type="button"
              variant="secondary"
              size="lg"
              onClick={onClose}
              className="flex-1"
            >
              {t.bookingOverlay.cancel}
            </Button>
            <Button
              type="submit"
              size="lg"
              disabled={isSubmitting}
              className="flex-1"
            >
              {isSubmitting ? t.bookingOverlay.submitting : t.bookingOverlay.inquireNow}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
