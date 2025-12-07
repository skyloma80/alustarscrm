'use client'

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { 
  Mail, 
  Phone, 
  MapPin, 
  Globe, 
  CreditCard,
  User,
  CheckCircle2
} from "lucide-react"

interface OverviewTabProps {
  customer: any
  contacts: any[]
}

export default function OverviewTab({ customer, contacts }: OverviewTabProps) {
  const primaryContact = contacts.find(c => c.is_primary)

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Left Column - Main Info */}
      <div className="lg:col-span-2 space-y-6">
        {/* Basic Information */}
        <Card>
          <CardHeader>
            <CardTitle>Basic Information</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium text-muted-foreground">Industry</label>
                <p className="mt-1">{customer.industry || "-"}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-muted-foreground">Source</label>
                <p className="mt-1">{customer.source || "-"}</p>
              </div>
            </div>

            <Separator />

            <div>
              <label className="text-sm font-medium text-muted-foreground">Location</label>
              <div className="mt-1 flex items-start gap-2">
                <MapPin className="h-4 w-4 text-muted-foreground mt-0.5" />
                <div>
                  <p>{customer.country || "-"} {customer.city && `• ${customer.city}`}</p>
                  {customer.address && (
                    <p className="text-sm text-muted-foreground mt-1">{customer.address}</p>
                  )}
                </div>
              </div>
            </div>

            {customer.website && (
              <>
                <Separator />
                <div>
                  <label className="text-sm font-medium text-muted-foreground">Website</label>
                  <div className="mt-1 flex items-center gap-2">
                    <Globe className="h-4 w-4 text-muted-foreground" />
                    <a 
                      href={customer.website} 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="text-primary hover:underline"
                    >
                      {customer.website}
                    </a>
                  </div>
                </div>
              </>
            )}

            {customer.notes && (
              <>
                <Separator />
                <div>
                  <label className="text-sm font-medium text-muted-foreground">Notes</label>
                  <p className="mt-1 text-sm whitespace-pre-wrap">{customer.notes}</p>
                </div>
              </>
            )}
          </CardContent>
        </Card>

        {/* Business Details */}
        <Card>
          <CardHeader>
            <CardTitle>Business Details</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium text-muted-foreground">Payment Terms</label>
                <p className="mt-1">{customer.payment_term || "-"}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-muted-foreground">Currency</label>
                <p className="mt-1">{customer.currency || "-"}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-muted-foreground">Credit Limit</label>
                <div className="mt-1 flex items-center gap-1">
                  <CreditCard className="h-4 w-4 text-muted-foreground" />
                  <p>{customer.credit_limit ? `${customer.currency} ${customer.credit_limit.toLocaleString()}` : "-"}</p>
                </div>
              </div>
              <div>
                <label className="text-sm font-medium text-muted-foreground">Tax ID</label>
                <p className="mt-1">{customer.tax_id || "-"}</p>
              </div>
            </div>

            {customer.tags && customer.tags.length > 0 && (
              <>
                <Separator />
                <div>
                  <label className="text-sm font-medium text-muted-foreground">Tags</label>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {customer.tags.map((tag: string, index: number) => (
                      <Badge key={index} variant="outline">{tag}</Badge>
                    ))}
                  </div>
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Right Column - Contacts */}
      <div className="space-y-6">
        {/* Primary Contact Card */}
        {primaryContact && (
          <Card className="border-primary">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg">Primary Contact</CardTitle>
                <Badge variant="default" className="gap-1">
                  <CheckCircle2 className="h-3 w-3" />
                  Primary
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center gap-2">
                <User className="h-4 w-4 text-muted-foreground" />
                <div>
                  <p className="font-medium">{primaryContact.name}</p>
                  {primaryContact.position && (
                    <p className="text-sm text-muted-foreground">{primaryContact.position}</p>
                  )}
                  {primaryContact.department && (
                    <p className="text-xs text-muted-foreground">{primaryContact.department}</p>
                  )}
                </div>
              </div>

              <Separator />

              {primaryContact.email && (
                <div className="flex items-center gap-2 text-sm">
                  <Mail className="h-4 w-4 text-muted-foreground" />
                  <a href={`mailto:${primaryContact.email}`} className="text-primary hover:underline">
                    {primaryContact.email}
                  </a>
                </div>
              )}

              {(primaryContact.phone || primaryContact.mobile) && (
                <div className="flex items-center gap-2 text-sm">
                  <Phone className="h-4 w-4 text-muted-foreground" />
                  <span>{primaryContact.phone || primaryContact.mobile}</span>
                </div>
              )}

              {primaryContact.wechat && (
                <div className="flex items-center gap-2 text-sm">
                  <span className="text-muted-foreground">WeChat:</span>
                  <span>{primaryContact.wechat}</span>
                </div>
              )}

              {primaryContact.whatsapp && (
                <div className="flex items-center gap-2 text-sm">
                  <span className="text-muted-foreground">WhatsApp:</span>
                  <span>{primaryContact.whatsapp}</span>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* Other Contacts */}
        {contacts.filter(c => !c.is_primary).length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Other Contacts</CardTitle>
              <CardDescription>{contacts.filter(c => !c.is_primary).length} additional contact(s)</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {contacts.filter(c => !c.is_primary).map((contact) => (
                <div key={contact.id} className="space-y-2 pb-4 last:pb-0 border-b last:border-0">
                  <div className="flex items-center gap-2">
                    <User className="h-4 w-4 text-muted-foreground" />
                    <div>
                      <p className="font-medium text-sm">{contact.name}</p>
                      {contact.position && (
                        <p className="text-xs text-muted-foreground">{contact.position}</p>
                      )}
                    </div>
                  </div>
                  {contact.email && (
                    <div className="flex items-center gap-2 text-xs">
                      <Mail className="h-3 w-3 text-muted-foreground" />
                      <a href={`mailto:${contact.email}`} className="text-primary hover:underline truncate">
                        {contact.email}
                      </a>
                    </div>
                  )}
                  {(contact.phone || contact.mobile) && (
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <Phone className="h-3 w-3" />
                      <span>{contact.phone || contact.mobile}</span>
                    </div>
                  )}
                </div>
              ))}
            </CardContent>
          </Card>
        )}

        {/* Quick Info */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Quick Info</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Created</span>
              <span>{new Date(customer.created_at).toLocaleDateString()}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Last Updated</span>
              <span>{new Date(customer.updated_at).toLocaleDateString()}</span>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
