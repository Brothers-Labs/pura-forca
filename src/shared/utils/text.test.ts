import { getInitials } from './text';

describe('getInitials', () => {
  it('uses the first and last names', () => {
    expect(getInitials('Cliente Demonstração')).toBe('CD');
    expect(getInitials('  ana maria de souza ')).toBe('AS');
  });

  it('uses a single initial for one word', () => {
    expect(getInitials('Pedro')).toBe('P');
  });

  it('returns an empty string for a blank name', () => {
    expect(getInitials('   ')).toBe('');
  });
});
