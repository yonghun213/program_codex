import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import crypto from 'crypto';

export async function POST(request: NextRequest) {
  try {
    const { email } = await request.json();

    if (!email) {
      return NextResponse.json({ error: 'Email is required' }, { status: 400 });
    }

    // Find user by email
    const user = await prisma.user.findUnique({
      where: { email }
    });

    // Always return success to prevent email enumeration
    if (!user) {
      return NextResponse.json({ 
        message: 'If an account exists with this email, you will receive reset instructions.' 
      });
    }

    // Generate reset token
    const resetToken = crypto.randomBytes(32).toString('hex');
    const resetTokenExpiry = new Date(Date.now() + 3600000); // 1 hour from now

    // Store reset token in Setting table (temporary solution)
    // In production, you would have a dedicated PasswordResetToken table
    await prisma.setting.upsert({
      where: { key: `password_reset_${user.id}` },
      update: { value: JSON.stringify({ token: resetToken, expiry: resetTokenExpiry }) },
      create: { key: `password_reset_${user.id}`, value: JSON.stringify({ token: resetToken, expiry: resetTokenExpiry }) }
    });

    // In a real application, you would send an email here
    // For now, we'll just log it (in development) or use a notification
    console.log(`Password reset requested for ${email}. Token: ${resetToken}`);

    // Create a notification for the admin
    try {
      const adminUsers = await prisma.user.findMany({
        where: { role: 'ADMIN' }
      });

      for (const admin of adminUsers) {
        await prisma.notification.create({
          data: {
            userId: admin.id,
            type: 'PASSWORD_RESET_REQUEST',
            title: 'Password Reset Request',
            message: `User ${email} has requested a password reset. Please contact them or reset their password in Admin settings.`,
            payload: JSON.stringify({ email, userId: user.id })
          }
        });
      }
    } catch (notifError) {
      console.error('Failed to create notification:', notifError);
    }

    return NextResponse.json({ 
      message: 'If an account exists with this email, you will receive reset instructions.',
      // In development, include additional info
      ...(process.env.NODE_ENV === 'development' && { 
        dev_note: 'In production, an email would be sent. For now, contact admin to reset password.' 
      })
    });

  } catch (error) {
    console.error('Forgot password error:', error);
    return NextResponse.json({ error: 'An error occurred' }, { status: 500 });
  }
}
