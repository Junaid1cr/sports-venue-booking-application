import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import type { Venue } from '@/lib/types';
import { VenueCard } from './VenueCard';

const venue: Venue = {
  id: 'v1',
  name: 'Ace Tennis Club',
  sport: 'Tennis',
  city: 'Bangalore',
  location: 'Indiranagar',
  pricePerSlot: 800,
  description: null,
  imageUrl: null,
  openTime: '06:00',
  closeTime: '22:00',
  amenities: ['Parking', 'Floodlights'],
  rating: 4.5,
  ratingCount: 64,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
};

function renderCard() {
  return render(
    <MemoryRouter>
      <VenueCard venue={venue} />
    </MemoryRouter>,
  );
}

describe('VenueCard', () => {
  it('renders the venue name, sport, location and price', () => {
    renderCard();
    expect(
      screen.getByRole('heading', { name: 'Ace Tennis Club' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Tennis')).toBeInTheDocument();
    expect(screen.getByText(/Indiranagar · Bangalore/)).toBeInTheDocument();
    expect(screen.getByText(/800/)).toBeInTheDocument();
  });

  it('links to the venue detail page', () => {
    renderCard();
    expect(screen.getByRole('link')).toHaveAttribute('href', '/venues/v1');
  });
});
