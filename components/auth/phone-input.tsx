'use client';

import { useState, useRef, useEffect } from 'react';
import { Input } from '@/components/ui/input';
import { Phone, ChevronDown, Search } from 'lucide-react';
import { COUNTRY_CODES } from '@/lib/country-codes';
import { Button } from '@/components/ui/button';

interface PhoneInputProps {
  value: string;
  onChange: (value: string) => void;
  countryCode?: string;
  onCountryChange?: (code: string) => void;
  placeholder?: string;
  disabled?: boolean;
}

export function PhoneInput({
  value,
  onChange,
  countryCode = 'US',
  onCountryChange,
  placeholder = '555-000-0000',
  disabled = false,
}: PhoneInputProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const dropdownRef = useRef<HTMLDivElement>(null);

  const currentCountry = COUNTRY_CODES.find((c) => c.code === countryCode);
  const filteredCountries = COUNTRY_CODES.filter(
    (c) =>
      c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.code.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.dial.includes(searchTerm)
  );

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSelectCountry = (code: string) => {
    onCountryChange?.(code);
    setIsOpen(false);
    setSearchTerm('');
  };

  const formatPhoneNumber = (input: string) => {
    const digits = input.replace(/\D/g, '');
    
    if (digits.length <= 3) {
      return digits;
    } else if (digits.length <= 6) {
      return `${digits.slice(0, 3)}-${digits.slice(3)}`;
    } else {
      return `${digits.slice(0, 3)}-${digits.slice(3, 6)}-${digits.slice(6, 10)}`;
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const formatted = formatPhoneNumber(e.target.value);
    onChange(formatted);
  };

  return (
    <div className="space-y-2">
      <div className="flex gap-2">
        {/* Country Selector */}
        <div className="relative w-20 sm:w-24" ref={dropdownRef}>
          <Button
            type="button"
            variant="outline"
            onClick={() => setIsOpen(!isOpen)}
            disabled={disabled}
            className="w-full justify-center gap-1 px-2"
          >
            <span className="text-xs sm:text-sm font-semibold truncate">
              {currentCountry?.dial || '+1'}
            </span>
            <ChevronDown className="h-3 w-3 sm:h-4 sm:w-4 opacity-50 flex-shrink-0" />
          </Button>

          {isOpen && (
            <div className="absolute top-full left-0 right-0 z-50 mt-1 rounded-md border border-gray-200 bg-white shadow-lg">
              <div className="sticky top-0 border-b bg-white p-2">
                <div className="relative">
                  <Search className="absolute left-2 top-2.5 h-4 w-4 text-gray-400" />
                  <Input
                    placeholder="Search country..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-8 h-8 text-sm"
                    autoFocus
                  />
                </div>
              </div>
              <div className="max-h-64 overflow-y-auto">
                {filteredCountries.length > 0 ? (
                  filteredCountries.map((country) => (
                    <button
                      key={country.code}
                      type="button"
                      onClick={() => handleSelectCountry(country.code)}
                      className={`w-full px-3 py-2 text-left text-sm hover:bg-gray-100 ${
                        country.code === countryCode ? 'bg-green-50 text-green-700 font-medium' : ''
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span>{country.name}</span>
                        <span className="text-gray-500 font-mono text-xs">{country.dial}</span>
                      </div>
                    </button>
                  ))
                ) : (
                  <div className="px-3 py-2 text-sm text-gray-500 text-center">
                    No countries found
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Phone Input */}
        <div className="relative flex-1">
          <div className="pointer-events-none absolute inset-y-0 left-3 flex items-center">
            <Phone className="h-4 w-4 text-muted-foreground" />
          </div>
          <Input
            type="tel"
            value={value}
            onChange={handleChange}
            placeholder={placeholder}
            disabled={disabled}
            className="pl-10 text-base sm:text-lg font-medium"
          />
        </div>
      </div>
    </div>
  );
}
