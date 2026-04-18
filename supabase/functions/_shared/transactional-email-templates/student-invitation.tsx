/// <reference types="npm:@types/react@18.3.1" />
import * as React from 'npm:react@18.3.1'
import {
  Body,
  Button,
  Container,
  Head,
  Heading,
  Hr,
  Html,
  Preview,
  Section,
  Text,
} from 'npm:@react-email/components@0.0.22'
import type { TemplateEntry } from './registry.ts'

const SITE_NAME = 'GrowPath LMS'

interface InvitationProps {
  fullName?: string
  inviteUrl?: string
  courses?: string[]
  institutionName?: string | null
  expiresAt?: string
}

const StudentInvitationEmail = ({
  fullName = 'there',
  inviteUrl = 'https://example.com',
  courses = [],
  institutionName = null,
  expiresAt,
}: InvitationProps) => {
  const expiry = expiresAt
    ? new Date(expiresAt).toLocaleDateString(undefined, {
        weekday: 'long',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    : null

  return (
    <Html lang="en" dir="ltr">
      <Head />
      <Preview>You've been invited to join {SITE_NAME}</Preview>
      <Body style={main}>
        <Container style={container}>
          <Section style={hero}>
            <Heading style={h1}>You're invited, {fullName} 🎓</Heading>
            <Text style={subtitle}>
              {institutionName
                ? `${institutionName} has invited you to start learning on ${SITE_NAME}.`
                : `An admin has invited you to start learning on ${SITE_NAME}.`}
            </Text>
          </Section>

          {courses.length > 0 && (
            <Section style={card}>
              <Text style={cardTitle}>
                {courses.length === 1 ? 'Your course' : `Your ${courses.length} courses`}
              </Text>
              {courses.map((c, i) => (
                <Text key={i} style={courseItem}>
                  • {c}
                </Text>
              ))}
            </Section>
          )}

          <Section style={ctaWrap}>
            <Button style={button} href={inviteUrl}>
              Accept Invitation
            </Button>
            <Text style={small}>
              Or paste this link into your browser:
              <br />
              <span style={linkText}>{inviteUrl}</span>
            </Text>
          </Section>

          {expiry && (
            <Section style={noticeBox}>
              <Text style={noticeText}>
                ⏰ This invitation expires on <strong>{expiry}</strong>
              </Text>
            </Section>
          )}

          <Hr style={hr} />
          <Text style={footer}>
            If you weren't expecting this invitation, you can safely ignore this email.
          </Text>
        </Container>
      </Body>
    </Html>
  )
}

export const template = {
  component: StudentInvitationEmail,
  subject: (data: Record<string, any>) =>
    `You've been invited to join ${SITE_NAME}${data?.fullName ? `, ${data.fullName}` : ''}`,
  displayName: 'Student invitation',
  previewData: {
    fullName: 'Jane Doe',
    inviteUrl: 'https://app.example.com/invite/abc123',
    courses: ['Intro to Web Development', 'Advanced React Patterns'],
    institutionName: 'Acme Academy',
    expiresAt: new Date(Date.now() + 48 * 3600 * 1000).toISOString(),
  },
} satisfies TemplateEntry

const main = {
  backgroundColor: '#ffffff',
  fontFamily: '"DM Sans", -apple-system, BlinkMacSystemFont, Arial, sans-serif',
  padding: '40px 0',
}
const container = { padding: '0 24px', maxWidth: '560px', margin: '0 auto' }
const hero = { textAlign: 'center' as const, marginBottom: '28px' }
const h1 = {
  fontSize: '28px',
  fontWeight: 'bold' as const,
  color: 'hsl(250, 30%, 12%)',
  margin: '0 0 12px',
}
const subtitle = {
  fontSize: '15px',
  color: 'hsl(250, 10%, 46%)',
  lineHeight: '1.6',
  margin: '0',
}
const card = {
  backgroundColor: 'hsl(256, 50%, 97%)',
  border: '1px solid hsl(256, 30%, 90%)',
  borderRadius: '12px',
  padding: '20px 22px',
  margin: '0 0 28px',
}
const cardTitle = {
  fontSize: '13px',
  fontWeight: '600' as const,
  color: 'hsl(256, 65%, 45%)',
  textTransform: 'uppercase' as const,
  letterSpacing: '0.04em',
  margin: '0 0 12px',
}
const courseItem = {
  fontSize: '15px',
  color: 'hsl(250, 30%, 18%)',
  margin: '4px 0',
  lineHeight: '1.5',
}
const ctaWrap = { textAlign: 'center' as const, margin: '0 0 28px' }
const button = {
  backgroundColor: 'hsl(256, 65%, 45%)',
  color: '#ffffff',
  fontSize: '15px',
  fontWeight: '600' as const,
  borderRadius: '12px',
  padding: '14px 32px',
  textDecoration: 'none',
  display: 'inline-block',
}
const small = {
  fontSize: '12px',
  color: 'hsl(250, 10%, 55%)',
  margin: '20px 0 0',
  lineHeight: '1.5',
}
const linkText = { color: 'hsl(256, 65%, 45%)', wordBreak: 'break-all' as const }
const noticeBox = {
  backgroundColor: 'hsl(40, 90%, 96%)',
  border: '1px solid hsl(40, 70%, 85%)',
  borderRadius: '10px',
  padding: '12px 16px',
  margin: '0 0 20px',
}
const noticeText = {
  fontSize: '13px',
  color: 'hsl(30, 50%, 30%)',
  margin: '0',
  textAlign: 'center' as const,
}
const hr = { borderColor: 'hsl(250, 10%, 90%)', margin: '24px 0' }
const footer = {
  fontSize: '12px',
  color: 'hsl(250, 10%, 55%)',
  textAlign: 'center' as const,
  margin: '0',
}
