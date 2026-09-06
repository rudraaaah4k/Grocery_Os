import { Request, Response, NextFunction } from 'express';
import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import prisma from '../../config/prisma';
import { createError } from '../../middleware/errorHandler';
import { getStoreIdForUser } from '../../utils/store';
import { sendEmail } from '../../utils/mailer';

/**
 * GET /api/admin/team
 */
export async function listTeam(req: Request, res: Response, next: NextFunction) {
  try {
    const storeId = await getStoreIdForUser(req.user!);

    const team = await prisma.user.findMany({
      where: {
        storeId,
        role: { in: ['ADMIN', 'STAFF'] },
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        isActive: true,
        permissions: true,
        createdAt: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    res.json({ team });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/admin/team/invite
 */
export async function inviteTeamMember(req: Request, res: Response, next: NextFunction) {
  try {
    const storeId = await getStoreIdForUser(req.user!);
    const { name, email, role, permissions = [] } = req.body;

    if (!name || !email || !role) {
      throw createError('Name, email, and role are required', 400);
    }

    if (!['ADMIN', 'STAFF'].includes(role)) {
      throw createError('Role must be ADMIN or STAFF', 400);
    }

    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) {
      throw createError('Email is already registered', 400);
    }

    const tempPassword = crypto.randomBytes(6).toString('hex');
    const passwordHash = await bcrypt.hash(tempPassword, 10);

    const newUser = await prisma.user.create({
      data: {
        name,
        email,
        passwordHash,
        role,
        permissions: role === 'ADMIN' ? [] : permissions,
        storeId,
        emailVerified: new Date(),
      },
      select: { id: true, name: true, email: true, role: true, isActive: true },
    });

    // Send email with temp password
    const emailHtml = `
      <h1>Welcome to GroceryOS!</h1>
      <p>You have been invited as <strong>${role}</strong>.</p>
      <p>Your temporary password is: <strong>${tempPassword}</strong></p>
      <p>Please log in and change your password immediately.</p>
    `;
    sendEmail({
      to: email,
      subject: 'You have been invited to GroceryOS',
      html: emailHtml,
    }).catch(err => console.error('Failed to send invite email', err));

    res.status(201).json({ user: newUser, tempPassword });
  } catch (err) {
    next(err);
  }
}

/**
 * PUT /api/admin/team/:id
 */
export async function updateTeamMember(req: Request, res: Response, next: NextFunction) {
  try {
    const storeId = await getStoreIdForUser(req.user!);
    const { id } = req.params;
    const { role, isActive, permissions } = req.body;

    if (id === req.user!.userId) {
      throw createError('You cannot update your own role or status', 400);
    }

    const member = await prisma.user.findFirst({
      where: { id, storeId, role: { in: ['ADMIN', 'STAFF'] } },
    });

    if (!member) {
      throw createError('Team member not found', 404);
    }

    const data: any = {};
    if (role && ['ADMIN', 'STAFF'].includes(role)) {
      data.role = role;
      if (role === 'ADMIN') data.permissions = [];
    }
    if (isActive !== undefined) data.isActive = Boolean(isActive);
    if (permissions && Array.isArray(permissions) && member.role === 'STAFF' && (!role || role === 'STAFF')) {
       data.permissions = permissions;
    }

    const updatedUser = await prisma.user.update({
      where: { id },
      data,
      select: { id: true, name: true, email: true, role: true, isActive: true, permissions: true },
    });

    res.json({ user: updatedUser });
  } catch (err) {
    next(err);
  }
}
