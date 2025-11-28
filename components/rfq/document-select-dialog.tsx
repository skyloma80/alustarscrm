'use client';

import { useState, useEffect, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Check, ChevronDown, Search, Upload, X, Loader2 } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogClose,
} from '@/components/ui/dialog';
import { ScrollArea } from '@/components/ui/scroll-area';
import { cn } from '@/lib/utils';
import { createClient } from '@/lib/supabase/client';
import { sanitizeFileName } from '@/lib/supabase/storage';
import { useToast } from '@/components/ui/use-toast';

export interface ProjectDocument {
  id: string;
  name: string;
  size: number;
  path: string;
  created_at: string;
  type: string;
}

interface DocumentSelectDialogProps {
  projectId: string;
  selectedDocuments: string[];
  onSelect: (documentIds: string[]) => void;
  children: React.ReactNode;
  disabled?: boolean;
}

export function DocumentSelectDialog({
  projectId,
  selectedDocuments,
  onSelect,
  children,
  disabled = false,
}: DocumentSelectDialogProps) {
  const [open, setOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [documents, setDocuments] = useState<ProjectDocument[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  // Load project documents
  useEffect(() => {
    if (!open) return;
    
    const loadDocuments = async () => {
      setLoading(true);
      try {
        const supabase = createClient();
        const { data, error } = await supabase
          .from('files')
          .select('*')
          .eq('ref_id', projectId)
          .eq('scope', 'project');
        
        if (error) throw error;
        setDocuments(data || []);
      } catch (error) {
        console.error('Error loading documents:', error);
        toast({
          title: 'Error',
          description: 'Failed to load project documents',
          variant: 'destructive',
        });
      } finally {
        setLoading(false);
      }
    };

    loadDocuments();
  }, [open, projectId, toast]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setUploading(true);
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();

    try {
      const file = files[0];
      const sanitizedName = sanitizeFileName(file.name);
      const filePath = `projects/${projectId}/${Date.now()}-${sanitizedName}`;
      
      // Upload file to storage
      const { error: uploadError } = await supabase.storage
        .from('documents')
        .upload(filePath, file, { cacheControl: '3600', upsert: false });

      if (uploadError) throw uploadError;

      // Save file metadata
      const { data: inserted, error: insertError } = await supabase
        .from('files')
        .insert({
          name: file.name,
          path: filePath,
          size: file.size,
          type: file.type,
          scope: 'project',
          ref_id: projectId,
          uploaded_by: user?.id,
        })
        .select()
        .single();

      if (insertError) throw insertError;

      // Add new document to the list
      setDocuments(prev => [inserted, ...prev]);
      
      // Also select the newly uploaded document
      onSelect([...selectedDocuments, inserted.id]);
      
      toast({
        title: 'Success',
        description: 'Document uploaded successfully',
      });
    } catch (error) {
      console.error('Error uploading file:', error);
      toast({
        title: 'Error',
        description: 'Failed to upload document',
        variant: 'destructive',
      });
    } finally {
      setUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const toggleDocument = (documentId: string) => {
    onSelect(
      selectedDocuments.includes(documentId)
        ? selectedDocuments.filter(id => id !== documentId)
        : [...selectedDocuments, documentId]
    );
  };

  const filteredDocuments = documents.filter(doc =>
    doc.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {children}
      </DialogTrigger>
      <DialogContent className="max-w-3xl">
        <DialogHeader>
          <DialogTitle>Attach Supporting Documents</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="flex justify-between items-center gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search documents..."
                className="pl-9"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileChange}
              className="hidden"
              disabled={uploading}
            />
            <Button
              variant="outline"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading}
            >
              {uploading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Uploading...
                </>
              ) : (
                <>
                  <Upload className="mr-2 h-4 w-4" />
                  Upload New
                </>
              )}
            </Button>
          </div>

          <div className="flex items-center justify-between text-sm text-muted-foreground">
            <span>{selectedDocuments.length} selected</span>
            <span>{filteredDocuments.length} documents</span>
          </div>

          <div className="border rounded-md overflow-hidden">
            {loading ? (
              <div className="flex items-center justify-center p-8">
                <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                <span className="ml-2">Loading documents...</span>
              </div>
            ) : filteredDocuments.length === 0 ? (
              <div className="p-8 text-center text-muted-foreground">
                No documents found. Upload a new document to get started.
              </div>
            ) : (
              <ScrollArea className="h-96">
                <div className="divide-y">
                  {filteredDocuments.map((doc) => (
                    <div
                      key={doc.id}
                      className={cn(
                        'flex items-center p-4 hover:bg-accent cursor-pointer',
                        selectedDocuments.includes(doc.id) && 'bg-accent/50'
                      )}
                      onClick={() => toggleDocument(doc.id)}
                    >
                      <div className={cn(
                        'flex items-center justify-center h-5 w-5 rounded-sm border mr-3',
                        selectedDocuments.includes(doc.id)
                          ? 'bg-primary border-primary text-primary-foreground'
                          : 'border-muted'
                      )}>
                        {selectedDocuments.includes(doc.id) && <Check className="h-3.5 w-3.5" />}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="font-medium truncate">{doc.name}</div>
                        <div className="text-sm text-muted-foreground">
                          {formatFileSize(doc.size)} • {new Date(doc.created_at).toLocaleDateString()}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </ScrollArea>
            )}
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <DialogClose asChild>
              <Button variant="outline">Cancel</Button>
            </DialogClose>
            <DialogClose asChild>
              <Button>Done</Button>
            </DialogClose>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

// Helper function to format file size
function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}
