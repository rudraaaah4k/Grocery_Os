import React, { useState, useRef } from 'react';
import { Upload, X, Loader2 } from 'lucide-react';
import { adminApi } from '../../lib/api';
import { toast } from 'sonner';

interface ImageUploadProps {
  token: string;
  value: string;
  onChange: (url: string) => void;
  className?: string;
  placeholder?: string;
}

export default function ImageUpload({ token, value, onChange, className = '', placeholder = 'Upload Image' }: ImageUploadProps) {
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      toast.error('Please select an image file');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      toast.error('Image must be less than 5MB');
      return;
    }

    setUploading(true);
    try {
      const response = await adminApi.uploadImage(token, file);
      onChange(response.url);
      toast.success('Image uploaded successfully');
    } catch (err: any) {
      toast.error(err.message || 'Failed to upload image');
    } finally {
      setUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';
  const displayUrl = value.startsWith('/') ? `${API_URL.replace('/api', '')}${value}` : value;

  return (
    <div className={`relative ${className}`}>
      {value ? (
        <div className="relative group rounded-lg overflow-hidden border border-border bg-card">
          <img src={displayUrl} alt="Uploaded" className="w-full h-full object-cover max-h-[200px]" />
          <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onChange('');
              }}
              className="p-2 bg-destructive text-destructive-foreground rounded-full hover:bg-destructive/90 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          disabled={uploading}
          className="w-full h-32 flex flex-col items-center justify-center gap-2 border-2 border-dashed border-border rounded-lg bg-card hover:bg-muted/50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {uploading ? (
            <>
              <Loader2 className="w-6 h-6 text-primary-500 animate-spin" />
              <span className="text-sm text-muted-foreground">Uploading...</span>
            </>
          ) : (
            <>
              <Upload className="w-6 h-6 text-muted-foreground" />
              <span className="text-sm text-muted-foreground">{placeholder}</span>
            </>
          )}
        </button>
      )}
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleUpload}
        accept="image/*"
        className="hidden"
      />
    </div>
  );
}
