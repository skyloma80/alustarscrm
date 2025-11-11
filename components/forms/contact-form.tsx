"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Checkbox } from "@/components/ui/checkbox"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Trash2, Plus, User } from "lucide-react"
import { cn } from "@/lib/utils"

export interface Contact {
  id?: string
  name: string
  position: string
  department: string
  email: string
  phone: string
  mobile: string
  wechat: string
  whatsapp: string
  is_primary: boolean
  notes: string
}

interface ContactFormProps {
  contacts: Contact[]
  onChange: (contacts: Contact[]) => void
  entityType?: "customer" | "supplier"
}

export function ContactForm({ contacts, onChange, entityType = "customer" }: ContactFormProps) {
  const addContact = () => {
    const newContact: Contact = {
      name: "",
      position: "",
      department: "",
      email: "",
      phone: "",
      mobile: "",
      wechat: "",
      whatsapp: "",
      is_primary: contacts.length === 0, // 第一个联系人默认为主要联系人
      notes: "",
    }
    onChange([...contacts, newContact])
  }

  const removeContact = (index: number) => {
    const newContacts = contacts.filter((_, i) => i !== index)
    // 如果删除的是主要联系人，将第一个联系人设为主要
    if (contacts[index].is_primary && newContacts.length > 0) {
      newContacts[0].is_primary = true
    }
    onChange(newContacts)
  }

  const updateContact = (index: number, field: keyof Contact, value: any) => {
    const newContacts = [...contacts]
    newContacts[index] = { ...newContacts[index], [field]: value }
    
    // 如果设置为主要联系人，取消其他联系人的主要状态
    if (field === "is_primary" && value === true) {
      newContacts.forEach((contact, i) => {
        if (i !== index) {
          contact.is_primary = false
        }
      })
    }
    
    onChange(newContacts)
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>Contacts</CardTitle>
            <CardDescription>
              Add contact persons for this {entityType}
            </CardDescription>
          </div>
          <Button type="button" onClick={addContact} size="sm">
            <Plus className="h-4 w-4 mr-2" />
            Add Contact
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {contacts.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            <User className="h-12 w-12 mx-auto mb-2 opacity-50" />
            <p>No contacts added yet</p>
            <p className="text-sm">Click "Add Contact" to add a contact person</p>
          </div>
        ) : (
          contacts.map((contact, index) => (
            <Card
              key={index}
              className={cn(
                "relative",
                contact.is_primary && "border-primary shadow-sm"
              )}
            >
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <CardTitle className="text-base">
                      Contact {index + 1}
                    </CardTitle>
                    {contact.is_primary && (
                      <span className="text-xs bg-primary text-primary-foreground px-2 py-0.5 rounded">
                        Primary
                      </span>
                    )}
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => removeContact(index)}
                    className="h-8 w-8"
                  >
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Basic Info */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor={`contact-${index}-name`}>
                      Name <span className="text-destructive">*</span>
                    </Label>
                    <Input
                      id={`contact-${index}-name`}
                      value={contact.name ?? ""}
                      onChange={(e) => updateContact(index, "name", e.target.value)}
                      placeholder="John Smith"
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor={`contact-${index}-position`}>Position</Label>
                    <Input
                      id={`contact-${index}-position`}
                      value={contact.position ?? ""}
                      onChange={(e) => updateContact(index, "position", e.target.value)}
                      placeholder="Sales Manager"
                    />
                  </div>
                </div>

                {/* Contact Details */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor={`contact-${index}-email`}>
                      Email <span className="text-destructive">*</span>
                    </Label>
                    <Input
                      id={`contact-${index}-email`}
                      type="email"
                      value={contact.email ?? ""}
                      onChange={(e) => updateContact(index, "email", e.target.value)}
                      placeholder="john@example.com"
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor={`contact-${index}-department`}>Department</Label>
                    <Input
                      id={`contact-${index}-department`}
                      value={contact.department ?? ""}
                      onChange={(e) => updateContact(index, "department", e.target.value)}
                      placeholder="Sales"
                    />
                  </div>
                </div>

                {/* Phone Numbers */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor={`contact-${index}-phone`}>Office Phone</Label>
                    <Input
                      id={`contact-${index}-phone`}
                      value={contact.phone ?? ""}
                      onChange={(e) => updateContact(index, "phone", e.target.value)}
                      placeholder="+1 234 567 8900"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor={`contact-${index}-mobile`}>Mobile</Label>
                    <Input
                      id={`contact-${index}-mobile`}
                      value={contact.mobile ?? ""}
                      onChange={(e) => updateContact(index, "mobile", e.target.value)}
                      placeholder="+1 234 567 8900"
                    />
                  </div>
                </div>

                {/* Messaging Apps */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor={`contact-${index}-wechat`}>WeChat</Label>
                    <Input
                      id={`contact-${index}-wechat`}
                      value={contact.wechat ?? ""}
                      onChange={(e) => updateContact(index, "wechat", e.target.value)}
                      placeholder="WeChat ID"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor={`contact-${index}-whatsapp`}>WhatsApp</Label>
                    <Input
                      id={`contact-${index}-whatsapp`}
                      value={contact.whatsapp ?? ""}
                      onChange={(e) => updateContact(index, "whatsapp", e.target.value)}
                      placeholder="+1 234 567 8900"
                    />
                  </div>
                </div>

                {/* Notes */}
                <div className="space-y-2">
                  <Label htmlFor={`contact-${index}-notes`}>Notes</Label>
                  <Input
                    id={`contact-${index}-notes`}
                    value={contact.notes ?? ""}
                    onChange={(e) => updateContact(index, "notes", e.target.value)}
                    placeholder="Additional information..."
                  />
                </div>

                {/* Primary Contact Checkbox */}
                <div className="flex items-center space-x-2 pt-2 border-t">
                  <Checkbox
                    id={`contact-${index}-primary`}
                    checked={contact.is_primary}
                    onCheckedChange={(checked) =>
                      updateContact(index, "is_primary", !!checked)
                    }
                  />
                  <Label
                    htmlFor={`contact-${index}-primary`}
                    className="cursor-pointer font-normal"
                  >
                    Set as primary contact
                  </Label>
                  <p className="text-xs text-muted-foreground">
                    (Main point of communication)
                  </p>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </CardContent>
    </Card>
  )
}
