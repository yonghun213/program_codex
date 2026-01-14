import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

// GET - 사용자 설정 조회
export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const user = session.user as { id: string };

    // UserPreference 모델이 마이그레이션 후 사용 가능
    // 현재는 기본값 반환
    const defaultPreferences = {
      language: 'en',
      timezone: 'America/Toronto',
      dateFormat: 'YYYY-MM-DD',
      currency: 'CAD',
      theme: 'light',
      emailNotifications: true,
      pushNotifications: true
    };

    return NextResponse.json(defaultPreferences);
  } catch (error) {
    console.error('Get preferences error:', error);
    return NextResponse.json({ error: 'An error occurred' }, { status: 500 });
  }
}

// PUT - 사용자 설정 업데이트
export async function PUT(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const user = session.user as { id: string };
    const preferences = await request.json();

    // UserPreference 모델이 마이그레이션 후 사용 가능
    // 현재는 성공 응답만 반환
    console.log(`Preferences updated for user ${user.id}:`, preferences);

    return NextResponse.json({ 
      message: 'Preferences saved successfully',
      preferences 
    });
  } catch (error) {
    console.error('Update preferences error:', error);
    return NextResponse.json({ error: 'An error occurred' }, { status: 500 });
  }
}
