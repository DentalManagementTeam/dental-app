import React, { useState } from 'react';
import { X, Building2, Plus, Star, Phone, Mail, MapPin, CheckCircle2, Edit } from 'lucide-react';
import { LabProvider } from '../../types/dental';
import { getErrorMessage } from '../../lib/errors';

interface ManageLabProvidersModalProps {
  isOpen: boolean;
  onClose: () => void;
  providers: LabProvider[];
  onSaveProvider: (provider: Partial<LabProvider>) => Promise<void>;
}

export const ManageLabProvidersModal: React.FC<ManageLabProvidersModalProps> = ({
  isOpen,
  onClose,
  providers,
  onSaveProvider,
}) => {
  const [editingProvider, setEditingProvider] = useState<LabProvider | null>(null);
  const [isAdding, setIsAdding] = useState(false);

  // Form State
  const [name, setName] = useState('');
  const [contactPerson, setContactPerson] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [specialties, setSpecialties] = useState('');
  const [turnaround, setTurnaround] = useState<number>(5);
  const [rating, setRating] = useState<number>(4.8);
  const [saving, setSaving] = useState(false);

  if (!isOpen) return null;

  const handleStartAdd = () => {
    setEditingProvider(null);
    setName('');
    setContactPerson('');
    setPhone('');
    setEmail('');
    setAddress('');
    setSpecialties('Zirconia Crowns, E-Max, Implant Prosthetics');
    setTurnaround(5);
    setRating(4.8);
    setIsAdding(true);
  };

  const handleStartEdit = (p: LabProvider) => {
    setEditingProvider(p);
    setName(p.name);
    setContactPerson(p.contactPerson || '');
    setPhone(p.phone || '');
    setEmail(p.email || '');
    setAddress(p.address || '');
    setSpecialties(p.specialties || '');
    setTurnaround(p.averageTurnaroundDays);
    setRating(p.rating);
    setIsAdding(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      alert('Please enter a laboratory name.');
      return;
    }

    try {
      setSaving(true);
      await onSaveProvider({
        id: editingProvider?.id,
        name: name.trim(),
        contactPerson: contactPerson.trim() || undefined,
        phone: phone.trim() || undefined,
        email: email.trim() || undefined,
        address: address.trim() || undefined,
        specialties: specialties.trim() || undefined,
        averageTurnaroundDays: Number(turnaround),
        rating: Number(rating),
        isActive: true,
      });

      setIsAdding(false);
      setEditingProvider(null);
    } catch (err: unknown) {
      alert(`Failed to save laboratory provider: ${getErrorMessage(err)}`);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-2xl w-full p-6 shadow-2xl border border-slate-200 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between pb-4 border-b border-slate-200 sticky top-0 bg-white z-10">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-teal-50 text-teal-700 rounded-xl border border-teal-200">
              <Building2 className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-slate-800">Dental Laboratory Providers</h3>
              <p className="text-xs text-slate-500">Configure external prosthetic and digital CAD/CAM partners</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {!isAdding ? (
          <div className="mt-4 space-y-4">
            <div className="flex justify-between items-center">
              <span className="text-xs font-semibold text-slate-500">
                Registered Partners ({providers.length})
              </span>
              <button
                onClick={handleStartAdd}
                className="px-3 py-1.5 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 shadow-2xs transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add New Laboratory</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {providers.map((p) => (
                <div key={p.id} className="p-4 rounded-xl border border-slate-200 bg-white shadow-2xs flex flex-col justify-between">
                  <div>
                    <div className="flex items-start justify-between gap-1 mb-1.5">
                      <h4 className="font-bold text-slate-900 text-sm">{p.name}</h4>
                      <div className="flex items-center gap-1 text-[11px] font-bold text-amber-600 bg-amber-50 px-2 py-0.5 rounded border border-amber-200 shrink-0">
                        <Star className="w-3 h-3 fill-amber-500 text-amber-500" />
                        <span>{p.rating.toFixed(1)}</span>
                      </div>
                    </div>

                    <div className="text-xs text-slate-500 space-y-1 mb-2">
                      {p.contactPerson && <p className="font-medium text-slate-700">{p.contactPerson}</p>}
                      {p.phone && (
                        <div className="flex items-center gap-1.5 text-[11px]">
                          <Phone className="w-3 h-3 text-slate-400" />
                          <span>{p.phone}</span>
                        </div>
                      )}
                      {p.email && (
                        <div className="flex items-center gap-1.5 text-[11px]">
                          <Mail className="w-3 h-3 text-slate-400" />
                          <span className="truncate">{p.email}</span>
                        </div>
                      )}
                      {p.specialties && (
                        <div className="pt-1 text-[11px] text-teal-800 bg-teal-50/60 p-1.5 rounded-lg border border-teal-100">
                          {p.specialties}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px]">
                    <span className="text-slate-500">
                      Avg Turnaround: <strong>{p.averageTurnaroundDays} days</strong>
                    </span>
                    <button
                      onClick={() => handleStartEdit(p)}
                      className="text-teal-700 hover:text-teal-900 font-semibold flex items-center gap-1"
                    >
                      <Edit className="w-3 h-3" />
                      <span>Edit</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-4 space-y-3 text-xs">
            <h4 className="font-bold text-slate-900 pb-2 border-b border-slate-200">
              {editingProvider ? 'Edit Laboratory Provider' : 'Register New Laboratory'}
            </h4>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Laboratory Name *</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Apex Precision Dental Studio"
                className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-teal-500"
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Contact Person / Lead Ceramist</label>
                <input
                  type="text"
                  value={contactPerson}
                  onChange={(e) => setContactPerson(e.target.value)}
                  placeholder="e.g. Nuwan Jayasuriya"
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-teal-500"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Phone Number</label>
                <input
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+94 11 234 5678"
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-teal-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Email</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="cases@lab.lk"
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-teal-500"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Average Turnaround (Days)</label>
                <input
                  type="number"
                  value={turnaround}
                  onChange={(e) => setTurnaround(Number(e.target.value))}
                  min="1"
                  max="30"
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-teal-500"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Laboratory Address / Pickup Hub</label>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="No. 45, Union Place, Colombo 02"
                className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-teal-500"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Specialties & Capabilities</label>
              <input
                type="text"
                value={specialties}
                onChange={(e) => setSpecialties(e.target.value)}
                placeholder="Zirconia, IPS e.max, Custom Titanium Abutments, Valplast Flexible"
                className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-teal-500"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
              <button
                type="button"
                onClick={() => {
                  setIsAdding(false);
                  setEditingProvider(null);
                }}
                className="px-4 py-2 font-medium text-slate-600 hover:text-slate-800 rounded-xl border border-slate-200 hover:bg-slate-50 transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2 font-semibold text-white bg-teal-600 hover:bg-teal-700 rounded-xl shadow-xs transition-colors"
              >
                {saving ? 'Saving...' : editingProvider ? 'Update Provider' : 'Save Provider'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
