/**
 * Printer Settings Page
 *
 * This till's receipt printer: how receipts print, paper size / print area, and the printer
 * connection (see PrinterSettingsPanel). Receipt design comes from the management app's Receipt Settings.
 */

'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/router';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faArrowLeft } from '@fortawesome/free-solid-svg-icons';
import { useStaff } from '@/src/context/StaffContext';
import { hasPosPermission } from '@/src/lib/posPermissions';
import PrinterSettingsPanel from '@/src/components/printer/PrinterSettingsPanel';

export default function PrinterSettings() {
  const router = useRouter();
  const { staff, location } = useStaff();
  const canAccessPrinterSettings = hasPosPermission(staff, 'printerSettingsAccess');

  useEffect(() => {
    if (staff && !canAccessPrinterSettings) router.replace('/');
  }, [canAccessPrinterSettings, router, staff]);

  if (staff && !canAccessPrinterSettings) {
    return <div className="max-w-3xl mx-auto p-6 text-center text-gray-600">You do not have permission to access printer settings.</div>;
  }

  return (
    <div className="min-h-full bg-neutral-50">
      <div className="sticky top-0 z-30 bg-white border-b border-neutral-200">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-3 flex items-center gap-3">
          <button
            onClick={() => router.back()}
            className="flex items-center gap-2 px-4 h-11 bg-neutral-100 text-neutral-700 rounded-lg hover:bg-neutral-200 font-semibold"
          >
            <FontAwesomeIcon icon={faArrowLeft} className="w-4 h-4" />
            <span>Back</span>
          </button>
          <div className="min-w-0">
            <h1 className="text-xl sm:text-2xl font-bold text-neutral-900 leading-tight">Printer Settings</h1>
            <p className="text-sm text-neutral-500 hidden md:block">
              How this till prints. The receipt design (logo, company details, font, QR code and messages) is set in the
              management app under Setup → Receipt Settings.
            </p>
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto">
        <PrinterSettingsPanel staff={staff} location={location} />
      </div>
    </div>
  );
}
