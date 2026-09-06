import React from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { ShieldAlert } from 'lucide-react';
import Button from '../ui/Button';

interface RequirePermissionProps {
  children: React.ReactNode;
  permission: string;
}

export default function RequirePermission({ children, permission }: RequirePermissionProps) {
  const { user } = useAuth();
  const navigate = useNavigate();

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  // ADMIN always has full access
  if (user.role === 'ADMIN') {
    return <>{children}</>;
  }

  // Empty permissions = full access (legacy behavior)
  if (!user.permissions || user.permissions.length === 0) {
    return <>{children}</>;
  }

  // Check specific permission
  if (user.permissions.includes(permission)) {
    return <>{children}</>;
  }

  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] text-center px-4">
      <div className="w-16 h-16 bg-destructive/10 text-destructive rounded-full flex items-center justify-center mb-6">
        <ShieldAlert className="w-8 h-8" />
      </div>
      <h2 className="text-2xl font-display font-bold mb-2">Access Restricted</h2>
      <p className="text-muted-foreground max-w-md mb-8">
        You don't have the required permissions ({permission}) to view this module. Please contact your administrator if you believe this is an error.
      </p>
      <Button onClick={() => navigate(-1)} variant="outline">
        Go Back
      </Button>
    </div>
  );
}
