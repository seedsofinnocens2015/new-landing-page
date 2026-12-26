'use client';

import React, { useState, useEffect } from 'react';
import ThankYouModal from './ThankYouModal';

interface AppointmentModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function AppointmentModal({ isOpen, onClose }: AppointmentModalProps) {
   const [formData, setFormData] = useState({
    fullName: '',
    phoneNumber: '',
    center: 'Ranchi, Jharkhand',
    message: '',
  });
  const [isLoading, setIsLoading] = useState(false);
  const [utmParams, setUtmParams] = useState({ utm_source: '', utm_medium: '', utm_campaign: '' });

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const source = params.get('utm_source') || '';
    const campaign = params.get('utm_campaign') || '';
    let medium = params.get('utm_medium') || '';
    if (!medium) {
      if (source.toLowerCase().includes('youtube')) medium = 'youtube';
      else if (source.toLowerCase().includes('google')) medium = 'cpc';
    }
    setUtmParams({ utm_source: source, utm_medium: medium, utm_campaign: campaign });
  }, []);
  const [isSuccess, setIsSuccess] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!/^\d{10}$/.test(formData.phoneNumber)) {
      setErrorMessage('Please enter a valid 10-digit phone number');
      return;
    }
    setIsLoading(true);
    setErrorMessage('');
    
    try {
      // Prepare data for backend
      const payload = {
        fullName: formData.fullName,
        phoneNumber: formData.phoneNumber,
        center: formData.center,
        source: 'SOI | IVF | Google Form Fill | Ranchi',
        message: formData.message,
        utm_source: utmParams.utm_source,
        utm_medium: utmParams.utm_medium,
        utm_campaign: utmParams.utm_campaign,
      };

      // Get backend URL from environment or use relative path
      const backendUrl = process.env.NEXT_PUBLIC_BACKEND_URL || '';
      const apiEndpoint = `${backendUrl}/api/landing-pages`;

      const response = await fetch(apiEndpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      const data = await response.json();
      
      // Check for duplicate phone number error FIRST, before checking response.ok
      if (
        data.ExceptionType === 'MXDuplicateEntryException' ||
        data.ExceptionMessage?.includes('same Phone Number already exists') ||
        data.ExceptionMessage?.includes('Phone Number already exists') ||
        (data.Status === 'Error' && data.ExceptionMessage?.toLowerCase().includes('phone number'))
      ) {
        setErrorMessage('Already booked for this number');
        setIsLoading(false);
        return;
      }
      
      if (!response.ok || !data.ok) {
        throw new Error(data.message || data.ExceptionMessage || 'Failed to submit form');
      }
      
      console.log('Form submitted successfully:', data);
      setIsSuccess(true);
    } catch (error: any) {
      console.error('Error submitting form:', error);
      // Check if it's a duplicate error from response data
      if (error.message?.includes('Phone Number') || error.message?.includes('already exists')) {
        setErrorMessage('Already booked for this number');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    const updatedValue =
      name === 'phoneNumber' ? value.replace(/\D/g, '').slice(0, 10) : value;
    setFormData((prev) => ({
      ...prev,
      [name]: updatedValue,
    }));
    // Clear error message when user starts typing
    if (errorMessage) {
      setErrorMessage('');
    }
  };

  if (!isOpen) return null;

  const handleBackdropClick = (e: React.MouseEvent<HTMLDivElement>) => {
    // Never close modal if loading or success
    if (isLoading || isSuccess) {
      e.preventDefault();
      e.stopPropagation();
      return;
    }
    // Only close if clicking directly on backdrop (not modal content)
    if (e.target === e.currentTarget) {
      onClose();
    }
  };

  return (
    <div 
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/50 bg-opacity-50" 
      onClick={handleBackdropClick}
      onMouseDown={(e) => {
        // Prevent backdrop interaction during loading or success
        if (isLoading || isSuccess) {
          e.preventDefault();
          e.stopPropagation();
        }
      }}
    >
      <div 
        className="bg-white rounded-2xl shadow-lg p-12 w-full max-w-md relative max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
        onMouseDown={(e) => e.stopPropagation()}
      >
        {/* Close Button */}
        <button
          onClick={(e) => {
            e.stopPropagation();
            if (!isLoading && !isSuccess) {
              onClose();
            }
          }}
          disabled={isLoading || isSuccess}
          className="absolute top-4 right-4 text-gray-500 hover:text-gray-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          aria-label="Close modal"
        >
          <svg
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              d="M18 6L6 18M6 6l12 12"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>

        <form 
          onSubmit={handleSubmit}
          className="space-y-5"
          onClick={(e) => e.stopPropagation()}
          onMouseDown={(e) => e.stopPropagation()}
        >
            {/* Full Name Input */}
            <div>
              <input
                type="text"
                name="fullName"
                value={formData.fullName}
                onChange={handleChange}
                placeholder="पूरा नाम"
                className="w-full px-4 py-3 rounded-lg border border-pink-300 focus:outline-none focus:border-pink-500 focus:ring-1 focus:ring-pink-500 text-gray-700 placeholder-gray-400"
                required
                disabled={isLoading}
              />
            </div>

            {/* Phone Number Input with +91 prefix */}
            <div className="flex">
              <div className="px-4 py-3 rounded-l-lg border border-r-0 border-pink-300 bg-gray-50 flex items-center">
                <span className="text-gray-700 font-medium">+91</span>
              </div>
              <input
                type="tel"
                name="phoneNumber"
                value={formData.phoneNumber}
                onChange={handleChange}
                placeholder="फ़ोन नंबर"
                className="flex-1 px-4 py-3 rounded-r-lg border border-pink-300 focus:outline-none focus:border-pink-500 focus:ring-1 focus:ring-pink-500 text-gray-700 placeholder-gray-400"
                inputMode="numeric"
                pattern="[0-9]{10}"
                minLength={10}
                maxLength={10}
                required
                disabled={isLoading}
              />
            </div>

            {/* Select Center */}
            <div className="relative">
              <select
                name="center"
                value={formData.center}
                onChange={handleChange}
                className="w-full px-4 py-3 rounded-lg border border-pink-300 focus:outline-none focus:border-pink-500 focus:ring-1 focus:ring-pink-500 text-gray-700 appearance-none bg-white cursor-pointer"
                required
                disabled={isLoading}
              >
                <option value="" disabled>Select Center</option>
                <option value="Ranchi, Jharkhand">Ranchi, Jharkhand</option>
                <option value="Agra, Uttar Pradesh">Agra, Uttar Pradesh</option>
                <option value="Faridabad, Haryana">Faridabad, Haryana</option>
                <option value="Ghaziabad, Uttar Pradesh">Ghaziabad, Uttar Pradesh</option>
                <option value="Gorakhpur, Uttar Pradesh">Gorakhpur, Uttar Pradesh</option>
                <option value="Gurugram, Haryana">Gurugram, Haryana</option>
                <option value="Guwahati, Assam">Guwahati, Assam</option>
                <option value="Haldwani, Uttarakhand">Haldwani, Uttarakhand</option>
                <option value="Janakpuri, New Delhi">Janakpuri, New Delhi</option>
                <option value="Kanpur, Uttar Pradesh">Kanpur, Uttar Pradesh</option>
                <option value="Kasaragod, Kerala">Kasaragod, Kerala</option>
                <option value="Kochi, Kerala">Kochi, Kerala</option>
                <option value="Kolkata">Kolkata</option>
                <option value="Lucknow, Uttar Pradesh">Lucknow, Uttar Pradesh</option>
                <option value="Malviya Nagar, Delhi">Malviya Nagar, Delhi</option>
                <option value="Meerut, Uttar Pradesh">Meerut, Uttar Pradesh</option>
                <option value="Muzaffarpur, Bihar">Muzaffarpur, Bihar</option>
                <option value="Patna, Bihar">Patna, Bihar</option>
                <option value="Pitampura, New Delhi">Pitampura, New Delhi</option>
                <option value="Srinagar, J&K">Srinagar, J&K</option>
              </select>
              <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none">
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 16 16"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path
                    d="M4 6L8 10L12 6"
                    stroke="#000"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>
            </div>

            <div>
              <textarea
                name="message"
                value={formData.message}
                onChange={handleChange}
                placeholder="Message (Optional)"
                rows={1}
                maxLength={1000}
                className="w-full px-4 py-3 rounded-lg border border-pink-300 focus:outline-none focus:border-pink-500 focus:ring-1 focus:ring-pink-500 text-gray-700 placeholder-gray-400 resize-y"
                disabled={isLoading}
              />
            </div>

            {/* Error Message */}
            {errorMessage && (
              <div className="text-red-600 text-sm font-medium text-center py-2">
                {errorMessage}
              </div>
            )}

            {/* Get a Call Back Button */}
            <button
              type="submit"
              disabled={isLoading}
              onClick={(e) => {
                e.stopPropagation();
              }}
              className="w-full py-3 rounded-lg bg-gray-800 text-white font-semibold hover:bg-gray-900 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {isLoading ? (
                <>
                  <svg
                    className="animate-spin h-5 w-5 text-white"
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                  >
                    <circle
                      className="opacity-25"
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="4"
                    />
                    <path
                      className="opacity-75"
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                    />
                  </svg>
                  <span>Submitting...</span>
                </>
              ) : (
                'एक कॉल बैक प्राप्त करें'
              )}
            </button>
          </form>
      </div>
     
    </div>
  );
}
