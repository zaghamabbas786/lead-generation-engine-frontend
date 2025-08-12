'use client';

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/contexts/AuthContext';
import Button from '@/components/ui/Button';
import ConfirmationModal from '@/components/ui/ConfirmationModal';
import { leadsAPI, outreachAPI } from '@/lib/api';
import { 
  ArrowLeft, 
  Edit, 
  Trash2, 
  Mail, 
  Phone, 
  Building, 
  MapPin, 
  Globe,
  Linkedin,
  Sparkles,
  Calendar,
  User,
  CheckCircle,
  XCircle,
  AlertTriangle,
  Shield,
  Database,
  Clock,
  ExternalLink,
  Flag,
  Activity,
  Send,
  Bot,
  RefreshCw
} from 'lucide-react';
import toast from 'react-hot-toast';

interface Lead {
  id: string;
  email?: string;
  linkedinUrl?: string;
  firstName?: string;
  lastName?: string;
  jobTitle?: string;
  company?: string;
  phone?: string;
  website?: string;
  location?: string;
  status: string;
  source: string;
  isEnriched?: boolean;
  enrichedAt?: string;
  createdAt: string;
  updatedAt: string;
  enrichmentData?: {
    email: string;
    score: number;
    result: string;
    deliverable: boolean;
    disposable: boolean;
    webmail: boolean;
    accept_all: boolean;
    mx_records: boolean;
    smtp_server: boolean;
    smtp_check: boolean;
    sources: Array<{
      domain: string;
      uri: string;
      extracted_on: string;
      last_seen_on: string;
      still_on_page: boolean;
    }>;
    domain_info: {
      domain: string;
      organization: string;
      country: string;
      pattern: string;
    };
  };
  enrichmentHistory?: Array<{
    id: string;
    provider: string;
    success: boolean;
    createdAt: string;
    data?: any;
  }>;
  outreachLogs?: Array<{
    id: string;
    type: string;
    channel: string;
    subject?: string;
    message: string;
    status: string;
    sentAt?: string;
    deliveredAt?: string;
    openedAt?: string;
    clickedAt?: string;
    repliedAt?: string;
    error?: string;
    createdAt: string;
  }>;
}

export default function LeadDetailPage() {
  const { user } = useAuth();
  const router = useRouter();
  const params = useParams();
  const [lead, setLead] = useState<Lead | null>(null);
  const [loading, setLoading] = useState(true);
  const [enrichLoading, setEnrichLoading] = useState(false);
  
  // Email generation states
  const [emailContent, setEmailContent] = useState<{ subject: string; message: string } | null>(null);
  const [emailGenerating, setEmailGenerating] = useState(false);
  const [emailSending, setEmailSending] = useState(false);
  const [emailType, setEmailType] = useState<'initial_contact' | 'follow_up' | 'custom'>('initial_contact');
  const [customPrompt, setCustomPrompt] = useState('');
  const [outreachLogs, setOutreachLogs] = useState<any[]>([]);
  const [outreachLoading, setOutreachLoading] = useState(false);
  
  // Modal states
  const [deleteModal, setDeleteModal] = useState(false);
  const [sendEmailModal, setSendEmailModal] = useState(false);

  const leadId = params.id as string;

  useEffect(() => {
    if (!user) {
      router.push('/login');
      return;
    }
    if (leadId) {
      fetchLead();
    }
  }, [user, router, leadId]);

  const fetchLead = async () => {
    try {
      const response = await leadsAPI.getById(leadId);
      setLead(response.data);
      // Also fetch outreach logs when lead is loaded
      fetchOutreachLogs();
    } catch (error) {
      console.error('Failed to fetch lead:', error);
      toast.error('Lead not found');
      router.push('/leads');
    } finally {
      setLoading(false);
    }
  };

  const fetchOutreachLogs = async () => {
    if (!leadId) return;
    
    setOutreachLoading(true);
    try {
      const response = await outreachAPI.getOutreachLogs(leadId);
      setOutreachLogs(response.data);
    } catch (error) {
      console.error('Failed to fetch outreach logs:', error);
    } finally {
      setOutreachLoading(false);
    }
  };

  const handleEnrichLead = async () => {
    if (!lead) return;

    setEnrichLoading(true);
    try {
      const response = await leadsAPI.enrich(lead.id);
      if (response.data.success) {
        toast.success('Lead enriched successfully!');
        fetchLead(); // Refresh lead data
      } else {
        toast.error('Enrichment failed or no new data found');
      }
    } catch (error: any) {
      console.error('Enrichment error:', error);
      toast.error(error.response?.data?.message || 'Failed to enrich lead');
    } finally {
      setEnrichLoading(false);
    }
  };

  const handleDeleteLead = async () => {
    if (!lead) return;
    
    try {
      await leadsAPI.delete(lead.id);
      toast.success('Lead deleted successfully');
      router.push('/leads');
    } catch (error: any) {
      console.error('Delete error:', error);
      toast.error(error.response?.data?.message || 'Failed to delete lead');
    } finally {
      setDeleteModal(false);
    }
  };

  const handleGenerateEmail = async () => {
    if (!lead) return;

    setEmailGenerating(true);
    try {
      const response = await outreachAPI.generateEmail(lead.id, {
        emailType: emailType,
        customPrompt: emailType === 'custom' ? customPrompt : undefined,
      });
      
      setEmailContent(response.data);
      toast.success('Email generated successfully!');
    } catch (error: any) {
      console.error('Email generation error:', error);
      toast.error(error.response?.data?.message || 'Failed to generate email');
    } finally {
      setEmailGenerating(false);
    }
  };

  const handleSendEmail = async () => {
    if (!lead || !emailContent || !lead.email) return;

    setEmailSending(true);
    try {
      const response = await outreachAPI.sendEmail(lead.id, {
        subject: emailContent.subject,
        message: emailContent.message,
        to: lead.email,
      });

      if (response.data.success) {
        toast.success('Email sent successfully!');
        setEmailContent(null);
        // Refresh lead data and outreach logs
        fetchLead();
        fetchOutreachLogs();
      } else {
        toast.error(response.data.message || 'Failed to send email');
      }
    } catch (error: any) {
      console.error('Email sending error:', error);
      toast.error(error.response?.data?.message || 'Failed to send email');
    } finally {
      setEmailSending(false);
      setSendEmailModal(false);
    }
  };

  if (!user) return null;

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading lead...</p>
        </div>
      </div>
    );
  }

  if (!lead) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-4">Lead Not Found</h1>
          <Link href="/leads">
            <Button>Back to Leads</Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 text-black">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-white shadow-sm border-b">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Link href="/leads">
                <Button variant="ghost" size="sm">
                  <ArrowLeft className="w-4 h-4 mr-2" />
                  Back to Leads
                </Button>
              </Link>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">
                  {lead.firstName || lead.lastName 
                    ? `${lead.firstName || ''} ${lead.lastName || ''}`.trim()
                    : lead.email || 'Unknown Lead'
                  }
                </h1>
                <p className="text-sm text-gray-600">
                  {lead.jobTitle && lead.company 
                    ? `${lead.jobTitle} at ${lead.company}`
                    : lead.jobTitle || lead.company || 'Lead details'
                  }
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Button 
                onClick={handleEnrichLead}
                disabled={enrichLoading}
                variant="outline"
                className="text-purple-600 border-purple-600 hover:bg-purple-50"
              >
                <Sparkles className="w-4 h-4 mr-2" />
                {enrichLoading ? 'Enriching...' : 'Enrich'}
              </Button>

              <Link href={`/leads/${lead.id}/edit`}>
                <Button variant="outline" size="sm">
                  <Edit className="w-4 h-4 mr-2" />
                  Edit
                </Button>
              </Link>
              <Button 
                variant="outline" 
                size="sm"
                onClick={() => setDeleteModal(true)}
                className="text-red-600 border-red-600 hover:bg-red-50"
              >
                <Trash2 className="w-4 h-4 mr-2" />
                Delete
              </Button>
            </div>
          </div>
        </div>
      </header>

      <div className="container mx-auto px-4 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Information */}
          <div className="lg:col-span-2 space-y-6">
            {/* Contact Information */}
            <div className="bg-white rounded-lg shadow-sm p-6">
              <h2 className="text-lg font-semibold mb-4 flex items-center">
                <User className="w-5 h-5 mr-2" />
                Contact Information
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {lead.email && (
                  <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                    <Mail className="w-5 h-5 text-blue-600" />
                    <div>
                      <p className="text-sm text-gray-600">Email</p>
                      <a 
                        href={`mailto:${lead.email}`}
                        className="text-blue-600 hover:underline"
                      >
                        {lead.email}
                      </a>
                    </div>
                  </div>
                )}
                
                {lead.phone && (
                  <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                    <Phone className="w-5 h-5 text-green-600" />
                    <div>
                      <p className="text-sm text-gray-600">Phone</p>
                      <a 
                        href={`tel:${lead.phone}`}
                        className="text-green-600 hover:underline"
                      >
                        {lead.phone}
                      </a>
                    </div>
                  </div>
                )}

                {lead.company && (
                  <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                    <Building className="w-5 h-5 text-purple-600" />
                    <div>
                      <p className="text-sm text-gray-600">Company</p>
                      <p className="font-medium">{lead.company}</p>
                    </div>
                  </div>
                )}

                {lead.location && (
                  <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                    <MapPin className="w-5 h-5 text-red-600" />
                    <div>
                      <p className="text-sm text-gray-600">Location</p>
                      <p className="font-medium">{lead.location}</p>
                    </div>
                  </div>
                )}

                {lead.website && (
                  <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                    <Globe className="w-5 h-5 text-indigo-600" />
                    <div>
                      <p className="text-sm text-gray-600">Website</p>
                      <a 
                        href={lead.website.startsWith('http') ? lead.website : `https://${lead.website}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-indigo-600 hover:underline"
                      >
                        {lead.website}
                      </a>
                    </div>
                  </div>
                )}

                {lead.linkedinUrl && (
                  <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                    <Linkedin className="w-5 h-5 text-blue-700" />
                    <div>
                      <p className="text-sm text-gray-600">LinkedIn</p>
                      <a 
                        href={lead.linkedinUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-blue-700 hover:underline"
                      >
                        View Profile
                      </a>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Email Verification Details */}
            {lead.enrichmentData && (
              <div className="bg-white rounded-lg shadow-sm p-6">
                <h2 className="text-lg font-semibold mb-4 flex items-center">
                  <Shield className="w-5 h-5 mr-2 text-blue-600" />
                  Email Verification Details
                </h2>
                
                {/* Verification Score and Status */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
                  <div className="p-4 bg-gradient-to-r from-blue-50 to-blue-100 rounded-lg">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm text-blue-600 font-medium">Verification Score</p>
                        <p className="text-2xl font-bold text-blue-700">{lead.enrichmentData.score}%</p>
                      </div>
                      <Activity className="w-8 h-8 text-blue-600" />
                    </div>
                  </div>
                  
                  <div className="p-4 bg-gradient-to-r from-green-50 to-green-100 rounded-lg">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm text-green-600 font-medium">Deliverable</p>
                        <div className="flex items-center gap-2">
                          {lead.enrichmentData.deliverable ? (
                            <CheckCircle className="w-5 h-5 text-green-600" />
                          ) : (
                            <XCircle className="w-5 h-5 text-red-600" />
                          )}
                          <span className="font-medium text-gray-700">
                            {lead.enrichmentData.deliverable ? 'Yes' : 'No'}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                  
                  <div className="p-4 bg-gradient-to-r from-purple-50 to-purple-100 rounded-lg">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm text-purple-600 font-medium">Result</p>
                        <p className="font-bold text-purple-700 capitalize">{lead.enrichmentData.result}</p>
                      </div>
                      <Flag className="w-8 h-8 text-purple-600" />
                    </div>
                  </div>
                </div>

                {/* Technical Verification Details */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                  {[
                    { key: 'disposable', label: 'Disposable Email', icon: AlertTriangle },
                    { key: 'webmail', label: 'Webmail', icon: Mail },
                    { key: 'accept_all', label: 'Accept All', icon: CheckCircle },
                    { key: 'mx_records', label: 'MX Records', icon: Database },
                    { key: 'smtp_server', label: 'SMTP Server', icon: Globe },
                    { key: 'smtp_check', label: 'SMTP Check', icon: Shield }
                  ].map(({ key, label, icon: Icon }) => (
                    <div key={key} className="flex items-center gap-2 p-3 bg-gray-50 rounded-lg">
                      <Icon className={`w-4 h-4 ${
                        lead.enrichmentData![key as keyof typeof lead.enrichmentData] 
                          ? 'text-green-600' 
                          : 'text-gray-400'
                      }`} />
                      <div>
                        <p className="text-xs text-gray-600">{label}</p>
                        <p className="text-sm font-medium">
                          {lead.enrichmentData![key as keyof typeof lead.enrichmentData] ? 'Yes' : 'No'}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Domain Information */}
                {lead.enrichmentData.domain_info && (
                  <div className="mb-6">
                    <h3 className="text-md font-semibold mb-3 flex items-center">
                      <Globe className="w-4 h-4 mr-2 text-blue-600" />
                      Domain Information
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                      <div className="p-3 bg-gray-50 rounded-lg">
                        <p className="text-sm text-gray-600">Domain</p>
                        <p className="font-medium">{lead.enrichmentData.domain_info.domain}</p>
                      </div>
                      <div className="p-3 bg-gray-50 rounded-lg">
                        <p className="text-sm text-gray-600">Organization</p>
                        <p className="font-medium">{lead.enrichmentData.domain_info.organization}</p>
                      </div>
                      <div className="p-3 bg-gray-50 rounded-lg">
                        <p className="text-sm text-gray-600">Country</p>
                        <p className="font-medium">{lead.enrichmentData.domain_info.country}</p>
                      </div>
                      <div className="p-3 bg-gray-50 rounded-lg">
                        <p className="text-sm text-gray-600">Pattern</p>
                        <p className="font-medium font-mono text-sm">{lead.enrichmentData.domain_info.pattern}</p>
                      </div>
                    </div>
                  </div>
                )}

                {/* Email Sources */}
                {lead.enrichmentData.sources && lead.enrichmentData.sources.length > 0 && (
                  <div>
                    <h3 className="text-md font-semibold mb-3 flex items-center">
                      <Database className="w-4 h-4 mr-2 text-green-600" />
                      Email Sources ({lead.enrichmentData.sources.length})
                    </h3>
                    <div className="space-y-3 max-h-64 overflow-y-auto">
                      {lead.enrichmentData.sources.map((source, index) => (
                        <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-1">
                              <Globe className="w-4 h-4 text-blue-600" />
                              <span className="font-medium text-blue-600">{source.domain}</span>
                              {source.still_on_page && (
                                <span className="px-2 py-1 bg-green-100 text-green-700 text-xs rounded-full">
                                  Active
                                </span>
                              )}
                            </div>
                            <a 
                              href={source.uri} 
                              target="_blank" 
                              rel="noopener noreferrer"
                              className="text-sm text-blue-600 hover:underline flex items-center gap-1"
                            >
                              {source.uri}
                              <ExternalLink className="w-3 h-3" />
                            </a>
                            <div className="flex items-center gap-4 mt-2 text-xs text-gray-600">
                              <div className="flex items-center gap-1">
                                <Clock className="w-3 h-3" />
                                <span>Extracted: {new Date(source.extracted_on).toLocaleDateString()}</span>
                              </div>
                              <div className="flex items-center gap-1">
                                <Calendar className="w-3 h-3" />
                                <span>Last seen: {new Date(source.last_seen_on).toLocaleDateString()}</span>
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Enrichment History */}
            {lead.enrichmentHistory && lead.enrichmentHistory.length > 0 && (
              <div className="bg-white rounded-lg shadow-sm p-6">
                <h2 className="text-lg font-semibold mb-4 flex items-center">
                  <Sparkles className="w-5 h-5 mr-2 text-purple-600" />
                  Enrichment History
                </h2>
                <div className="space-y-3">
                  {lead.enrichmentHistory.map((enrichment) => (
                    <div 
                      key={enrichment.id}
                      className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
                    >
                      <div>
                        <p className="font-medium">{enrichment.provider}</p>
                        <p className="text-sm text-gray-600">
                          {new Date(enrichment.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                      <span 
                        className={`px-3 py-1 rounded-full text-xs font-medium ${
                          enrichment.success 
                            ? 'bg-green-100 text-green-800' 
                            : 'bg-red-100 text-red-800'
                        }`}
                      >
                        {enrichment.success ? 'Success' : 'Failed'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Email Composer */}
            {lead.email && (
              <div className="bg-white rounded-lg shadow-sm p-6 border-2 border-blue-100">
                <h2 className="text-lg font-semibold mb-4 flex items-center">
                  <Bot className="w-5 h-5 mr-2 text-blue-600" />
                  Email Composer
                </h2>
                
                {/* Email Type Selection */}
                <div className="mb-4">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Email Type
                  </label>
                  <div className="flex gap-2 mb-3">
                    <button
                      onClick={() => setEmailType('initial_contact')}
                      className={`px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                        emailType === 'initial_contact'
                          ? 'bg-blue-100 text-blue-800 border border-blue-300'
                          : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                      }`}
                    >
                      Initial Contact
                    </button>
                    <button
                      onClick={() => setEmailType('follow_up')}
                      className={`px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                        emailType === 'follow_up'
                          ? 'bg-blue-100 text-blue-800 border border-blue-300'
                          : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                      }`}
                    >
                      Follow Up
                    </button>
                    <button
                      onClick={() => setEmailType('custom')}
                      className={`px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                        emailType === 'custom'
                          ? 'bg-blue-100 text-blue-800 border border-blue-300'
                          : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                      }`}
                    >
                      Custom
                    </button>
                  </div>
                  
                  {emailType === 'custom' && (
                    <textarea
                      value={customPrompt}
                      onChange={(e) => setCustomPrompt(e.target.value)}
                      placeholder="Enter your custom prompt for email generation..."
                      className="w-full p-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent mb-3"
                      rows={3}
                    />
                  )}
                </div>

                {/* Generate Button */}
                <div className="mb-4">
                  <Button
                    onClick={handleGenerateEmail}
                    disabled={emailGenerating}
                    className="bg-blue-600 hover:bg-blue-700 text-white"
                  >
                    {emailGenerating ? (
                      <>
                        <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                        Generating...
                      </>
                    ) : (
                      <>
                        <Bot className="w-4 h-4 mr-2" />
                        Generate Email
                      </>
                    )}
                  </Button>
                </div>

                {/* Email Editor */}
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      To:
                    </label>
                    <input
                      type="email"
                      value={lead.email}
                      disabled
                      className="w-full p-3 border border-gray-300 rounded-md bg-gray-50 text-gray-600"
                    />
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Subject:
                    </label>
                    <input
                      type="text"
                      value={emailContent?.subject || ''}
                      onChange={(e) => setEmailContent(prev => prev ? { ...prev, subject: e.target.value } : { subject: e.target.value, message: '' })}
                      placeholder="Enter email subject..."
                      className="w-full p-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Message:
                    </label>
                    <textarea
                      value={emailContent?.message || ''}
                      onChange={(e) => setEmailContent(prev => prev ? { ...prev, message: e.target.value } : { subject: '', message: e.target.value })}
                      placeholder="Write your email message here or generate one using AI..."
                      className="w-full p-4 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent font-mono text-sm"
                      rows={12}
                      style={{ lineHeight: '1.5', resize: 'vertical' }}
                    />
                  </div>

                  {/* Action Buttons */}
                  <div className="flex gap-3 pt-2">
                    <Button
                      onClick={() => setSendEmailModal(true)}
                      disabled={emailSending || !emailContent?.subject || !emailContent?.message}
                      className="bg-green-600 hover:bg-green-700 text-white"
                    >
                      <Send className="w-4 h-4 mr-2" />
                      Send Email
                    </Button>
                    
                    <Button
                      onClick={() => setEmailContent(null)}
                      variant="outline"
                      disabled={!emailContent}
                    >
                      Clear
                    </Button>

                    <Button
                      onClick={() => setEmailContent({ 
                        subject: `Quick question about ${lead.company || 'your business'}`,
                        message: `Hi ${lead.firstName || 'there'},\n\nI hope this email finds you well.\n\nBest regards,\n[Your Name]`
                      })}
                      variant="outline"
                    >
                      Template
                    </Button>
                  </div>
                </div>
              </div>
            )}

            {/* Email Outreach History */}
            <div className="bg-white rounded-lg shadow-sm p-6">
              <h2 className="text-lg font-semibold mb-4 flex items-center">
                <Mail className="w-5 h-5 mr-2 text-blue-600" />
                Email Outreach History
                {outreachLoading && (
                  <RefreshCw className="w-4 h-4 ml-2 animate-spin text-gray-400" />
                )}
              </h2>
              
              {outreachLogs.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  <Mail className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                  <p>No emails sent yet</p>
                  <p className="text-sm">Use the Email Composer above to send your first email</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {outreachLogs.map((log) => (
                    <div 
                      key={log.id}
                      className="border border-gray-200 rounded-lg p-4 hover:bg-gray-50 transition-colors"
                    >
                      <div className="flex items-start justify-between mb-3">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <Mail className="w-4 h-4 text-blue-600" />
                            <span className="font-medium text-gray-900">
                              {log.subject || 'No Subject'}
                            </span>
                            <span 
                              className={`px-2 py-1 rounded-full text-xs font-medium ${
                                log.status === 'SENT' 
                                  ? 'bg-green-100 text-green-800'
                                  : log.status === 'FAILED'
                                  ? 'bg-red-100 text-red-800'
                                  : 'bg-gray-100 text-gray-800'
                              }`}
                            >
                              {log.status}
                            </span>
                          </div>
                          <div className="flex items-center gap-4 text-sm text-gray-600 mb-2">
                            <div className="flex items-center gap-1">
                              <Calendar className="w-3 h-3" />
                              <span>
                                {log.sentAt 
                                  ? new Date(log.sentAt).toLocaleString()
                                  : new Date(log.createdAt).toLocaleString()
                                }
                              </span>
                            </div>
                            <span className="capitalize">{log.type.replace('_', ' ')}</span>
                            <span className="uppercase">{log.channel}</span>
                          </div>
                        </div>
                      </div>
                      
                      {log.message && (
                        <div className="bg-gray-50 rounded-md p-3 text-sm">
                          <p className="text-gray-700 whitespace-pre-wrap line-clamp-3">
                            {log.message.length > 200 
                              ? `${log.message.substring(0, 200)}...` 
                              : log.message
                            }
                          </p>
                        </div>
                      )}
                      
                      {log.error && (
                        <div className="mt-3 bg-red-50 border border-red-200 rounded-md p-3">
                          <p className="text-red-700 text-sm">
                            <strong>Error:</strong> {log.error}
                          </p>
                        </div>
                      )}
                      
                      {/* Email tracking info if available */}
                      {(log.deliveredAt || log.openedAt || log.clickedAt || log.repliedAt) && (
                        <div className="mt-3 flex gap-4 text-xs text-gray-600">
                          {log.deliveredAt && (
                            <div className="flex items-center gap-1">
                              <CheckCircle className="w-3 h-3 text-green-600" />
                              <span>Delivered: {new Date(log.deliveredAt).toLocaleString()}</span>
                            </div>
                          )}
                          {log.openedAt && (
                            <div className="flex items-center gap-1">
                              <Mail className="w-3 h-3 text-blue-600" />
                              <span>Opened: {new Date(log.openedAt).toLocaleString()}</span>
                            </div>
                          )}
                          {log.clickedAt && (
                            <div className="flex items-center gap-1">
                              <ExternalLink className="w-3 h-3 text-purple-600" />
                              <span>Clicked: {new Date(log.clickedAt).toLocaleString()}</span>
                            </div>
                          )}
                          {log.repliedAt && (
                            <div className="flex items-center gap-1">
                              <CheckCircle className="w-3 h-3 text-green-600" />
                              <span>Replied: {new Date(log.repliedAt).toLocaleString()}</span>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Lead Status */}
            <div className="bg-white rounded-lg shadow-sm p-6">
              <h3 className="text-lg font-semibold mb-4">Lead Status</h3>
              <div className="space-y-3">
                <div>
                  <p className="text-sm text-gray-600">Status</p>
                  <span className={`inline-block px-3 py-1 rounded-full text-xs font-medium ${
                    lead.status === 'ENRICHED' ? 'bg-green-100 text-green-800' :
                    lead.status === 'CONTACTED' ? 'bg-blue-100 text-blue-800' :
                    lead.status === 'CONVERTED' ? 'bg-purple-100 text-purple-800' :
                    'bg-gray-100 text-gray-800'
                  }`}>
                    {lead.status}
                  </span>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Source</p>
                  <p className="font-medium">{lead.source}</p>
                </div>
                {lead.isEnriched && lead.enrichedAt && (
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-purple-600" />
                    <div>
                      <p className="text-sm text-gray-600">Enriched</p>
                      <p className="font-medium">
                        {new Date(lead.enrichedAt).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                )}
                <div className="flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-gray-400" />
                  <div>
                    <p className="text-sm text-gray-600">Created</p>
                    <p className="font-medium">
                      {new Date(lead.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Quick Enrichment Summary */}
            {lead.enrichmentData && (
              <div className="bg-white rounded-lg shadow-sm p-6">
                <h3 className="text-lg font-semibold mb-4 flex items-center">
                  <Activity className="w-5 h-5 mr-2 text-blue-600" />
                  Quick Summary
                </h3>
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-600">Verification Score</span>
                    <span className="font-bold text-blue-600">{lead.enrichmentData.score}%</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-600">Deliverable</span>
                    <div className="flex items-center gap-1">
                      {lead.enrichmentData.deliverable ? (
                        <CheckCircle className="w-4 h-4 text-green-600" />
                      ) : (
                        <XCircle className="w-4 h-4 text-red-600" />
                      )}
                      <span className="text-sm font-medium">
                        {lead.enrichmentData.deliverable ? 'Yes' : 'No'}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-600">Sources Found</span>
                    <span className="font-medium">{lead.enrichmentData.sources?.length || 0}</span>
                  </div>
                  {lead.enrichmentData.domain_info && (
                    <div className="pt-2 border-t">
                      <p className="text-sm text-gray-600 mb-1">Organization</p>
                      <p className="font-medium text-sm">{lead.enrichmentData.domain_info.organization}</p>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Confirmation Modals */}
      <ConfirmationModal
        isOpen={deleteModal}
        onClose={() => setDeleteModal(false)}
        onConfirm={handleDeleteLead}
        title="Delete Lead"
        message={`Are you sure you want to delete ${lead.firstName || lead.lastName 
          ? `${lead.firstName || ''} ${lead.lastName || ''}`.trim()
          : lead.email || 'this lead'
        }? This action cannot be undone and will remove all associated data including email history and enrichment data.`}
        type="danger"
        confirmText="Delete Lead"
        cancelText="Keep Lead"
        loading={false}
      />

      <ConfirmationModal
        isOpen={sendEmailModal}
        onClose={() => setSendEmailModal(false)}
        onConfirm={handleSendEmail}
        title="Send Email"
        message={emailContent ? 
          `Are you sure you want to send the email "${emailContent.subject}" to ${lead?.email}? This email will be sent immediately.` :
          'Are you sure you want to send this email?'
        }
        type="info"
        confirmText="Send Email"
        cancelText="Cancel"
        loading={emailSending}
      />
    </div>
  );
}