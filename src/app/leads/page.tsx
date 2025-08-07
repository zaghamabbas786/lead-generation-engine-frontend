'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/contexts/AuthContext';
import Button from '@/components/ui/Button';
import { leadsAPI } from '@/lib/api';
import { Plus, Search, Download, BarChart3, Upload, Sparkles } from 'lucide-react';
import toast from 'react-hot-toast';
import Input from '@/components/ui/Input';

interface Lead {
  id: string;
  email?: string;
  linkedinUrl?: string;
  firstName?: string;
  lastName?: string;
  jobTitle?: string;
  company?: string;
  phone?: string;
  status: string;
  source: string;
  createdAt: string;
}

export default function LeadsPage() {
  const { user } = useAuth();
  const router = useRouter();
  const [leads, setLeads] = useState<Lead[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [uploadLoading, setUploadLoading] = useState(false);
  const [enrichEmail, setEnrichEmail] = useState('');
  const [enrichLoading, setEnrichLoading] = useState(false);

  useEffect(() => {
    if (!user) {
      router.push('/login');
      return;
    }
    fetchLeads();
  }, [user, router]);

  const fetchLeads = async () => {
    try {
      const response = await leadsAPI.getAll({ search });
      setLeads(response.data.leads);
    } catch (error) {
      console.error('Failed to fetch leads:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = () => {
    setLoading(true);
    fetchLeads();
  };

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.name.endsWith('.csv')) {
      toast.error('Please select a CSV file');
      return;
    }

    setUploadLoading(true);
    try {
      const response = await leadsAPI.bulkUpload(file);
      const { count, skipped, total } = response.data;
      
      if (count > 0 && skipped > 0) {
        toast.success(`Upload completed! Created ${count} new leads, skipped ${skipped} duplicates out of ${total} total.`);
      } else if (count > 0) {
        toast.success(`File uploaded successfully! Created ${count} leads.`);
      } else if (skipped > 0) {
        toast(`All ${skipped} leads were duplicates. No new leads created.`, { icon: '⚠️' });
      } else {
        toast(`No valid leads found in the file.`, { icon: 'ℹ️' });
      }
      
      fetchLeads(); // Refresh the leads list
    } catch (error: any) {
      console.error('Upload error:', error);
      toast.error(error.response?.data?.message || 'Failed to upload file');
    } finally {
      setUploadLoading(false);
      // Reset file input
      if (event.target) {
        event.target.value = '';
      }
    }
  };

  const handleEnrichEmail = async () => {
    if (!enrichEmail.trim()) {
      toast.error('Please enter an email address');
      return;
    }

    if (!enrichEmail.includes('@')) {
      toast.error('Please enter a valid email address');
      return;
    }

    setEnrichLoading(true);
    try {
      const response = await leadsAPI.enrichByEmail(enrichEmail.trim());
      if (response.data.success) {
        if (response.data.isNewLead) {
          toast.success('Lead created and enriched successfully!');
        } else {
          toast.success('Existing lead enriched successfully!');
        }
        setEnrichEmail(''); // Clear the input
        fetchLeads(); // Refresh the leads list
      } else {
        toast(response.data.message || 'Enrichment failed', { icon: '⚠️' });
        fetchLeads(); // Still refresh to show any changes
      }
    } catch (error: any) {
      console.error('Enrichment error:', error);
      if (error.response?.status === 400 && error.response?.data?.message?.includes('already exists')) {
        toast.error('A lead with this email already exists');
      } else {
        toast.error(error.response?.data?.message || 'Failed to enrich email');
      }
    } finally {
      setEnrichLoading(false);
    }
  };

  const handleEnrichEmailKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleEnrichEmail();
    }
  };

  if (!user) return null;

  return (
    <div className="min-h-screen bg-gray-50 text-black">
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="container mx-auto px-4 py-4">
          <div className="flex justify-between items-center">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Leads</h1>
              <p className="text-sm text-gray-600">Manage and track your leads</p>
            </div>
            <div className="flex items-center gap-3">
              <Link href="/dashboard">
                <Button variant="outline" size="sm">
                  <BarChart3 className="w-4 h-4 mr-2" />
                  Dashboard
                </Button>
              </Link>
              
              {/* File Upload Button */}
              <label className="relative cursor-pointer">
                <input
                  type="file"
                  accept=".csv"
                  onChange={handleFileUpload}
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                  disabled={uploadLoading}
                />
                <Button variant="outline" size="sm" disabled={uploadLoading}>
                  <Upload className="w-4 h-4 mr-2" />
                  {uploadLoading ? 'Uploading...' : 'Upload CSV'}
                </Button>
              </label>
              
              <Link href="/leads/new">
                <Button size="sm">
                  <Plus className="w-4 h-4 mr-2" />
                  Add Lead
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </header>

      <div className="container mx-auto px-4 py-8">
        {/* Search and Filters */}
        <div className="bg-white rounded-lg shadow-sm p-6 mb-6 text-black">
          <div className="flex flex-col sm:flex-row gap-4 items-center">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="text"
                placeholder="Search leads by name, email, or company..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
            <Button onClick={handleSearch} disabled={loading}>
              Search
            </Button>
            <Button variant="outline">
              <Download className="w-4 h-4 mr-2" />
              Export
            </Button>
          </div>
        </div>

        {/* Email Enrichment */}
        <div className="bg-gradient-to-r from-purple-50 to-blue-50 rounded-lg shadow-sm p-6 mb-6 text-black">
          <div className="flex flex-col sm:flex-row gap-4 items-center">
            <div className="flex-1">
              <h3 className="text-sm font-medium text-gray-700 mb-2">Quick Lead Enrichment</h3>
              <div className="relative">
                <Sparkles className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-purple-400" />
                <input
                  type="email"
                  placeholder="Enter email to automatically create and enrich lead..."
                  value={enrichEmail}
                  onChange={(e) => setEnrichEmail(e.target.value)}
                  onKeyPress={handleEnrichEmailKeyPress}
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                  disabled={enrichLoading}
                />
              </div>
            </div>
            <Button 
              onClick={handleEnrichEmail} 
              disabled={enrichLoading || !enrichEmail.trim()}
              className="bg-purple-600 hover:bg-purple-700 text-white"
            >
              {enrichLoading ? 'Enriching...' : 'Enrich Lead'}
            </Button>
          </div>
        </div>

        {/* Leads Table */}
        <div className="bg-white rounded-lg shadow-sm overflow-hidden">
          {loading ? (
            <div className="p-8 text-center">
              <div className="text-lg">Loading leads...</div>
            </div>
          ) : leads.length === 0 ? (
            <div className="p-8 text-center">
              <div className="text-gray-500 mb-4">No leads found</div>
              <Link href="/leads/new">
                <Button>
                  <Plus className="w-4 h-4 mr-2" />
                  Add Your First Lead
                </Button>
              </Link>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Contact
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Company
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Status
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Source
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Date Added
                    </th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {leads.map((lead) => (
                    <tr key={lead.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4">
                        <div>
                          <div className="text-sm font-medium text-gray-900">
                            {lead.firstName || lead.lastName 
                              ? `${lead.firstName || ''} ${lead.lastName || ''}`.trim()
                              : 'No name'
                            }
                          </div>
                          <div className="text-sm text-gray-500">{lead.email || 'No email'}</div>
                          {lead.jobTitle && (
                            <div className="text-xs text-gray-400">{lead.jobTitle}</div>
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-900">
                        {lead.company || '-'}
                      </td>
                      <td className="px-6 py-4">
                        <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                          lead.status === 'CONVERTED' ? 'bg-green-100 text-green-800' :
                          lead.status === 'CONTACTED' ? 'bg-blue-100 text-blue-800' :
                          lead.status === 'ENRICHED' ? 'bg-yellow-100 text-yellow-800' :
                          'bg-gray-100 text-gray-800'
                        }`}>
                          {lead.status}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-900">
                        {lead.source}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-500">
                        {new Date(lead.createdAt).toLocaleDateString()}
                      </td>
                      <td className="px-6 py-4 text-right text-sm font-medium">
                        <Link
                          href={`/leads/${lead.id}`}
                          className="text-blue-600 hover:text-blue-900"
                        >
                          View
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}