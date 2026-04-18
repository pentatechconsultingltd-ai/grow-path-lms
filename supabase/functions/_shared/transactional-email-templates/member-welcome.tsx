/// <reference types="npm:@types/react@18.3.1" />
import * as React from 'npm:react@18.3.1'
import {
  Body, Button, Container, Head, Heading, Hr, Html, Preview, Section, Text,
} from 'npm:@react-email/components@0.0.22'
import type { TemplateEntry } from './registry.ts'

const SITE_NAME = 'GrowPath LMS'

interface Props {
  name?: string
  email?: string
  password?: string
  loginUrl?: string
}

const MemberWelcome = ({ name = 'there', email = '', password = '', loginUrl = 'https://example.com' }: Props) => (
  <Html lang="en" dir="ltr">
    <Head />
    <Preview>Your {SITE_NAME} account is ready</Preview>
    <Body style={main}>
      <Container style={container}>
        <Heading style={h1}>Welcome, {name} 👋</Heading>
        <Text style={subtitle}>
          An account has been created for you on {SITE_NAME}. Use the temporary credentials below to sign in.
        </Text>

        <Section style={card}>
          <Text style={label}>Email</Text>
          <Text style={value}>{email}</Text>
          <Text style={label}>Temporary password</Text>
          <Text style={mono}>{password}</Text>
        </Section>

        <Section style={ctaWrap}>
          <Button style={button} href={loginUrl}>Sign in to your account</Button>
        </Section>

        <Text style={tip}>
          For your security, please change your password after your first sign-in.
        </Text>

        <Hr style={hr} />
        <Text style={footer}>If you didn't expect this email, you can safely ignore it.</Text>
      </Container>
    </Body>
  </Html>
)

export const template = {
  component: MemberWelcome,
  subject: `Your ${SITE_NAME} account is ready`,
  displayName: 'Member welcome (manual add)',
  previewData: {
    name: 'Jane Doe',
    email: 'jane@example.com',
    password: 'TempPass123!9',
    loginUrl: 'https://app.example.com/login',
  },
} satisfies TemplateEntry

const main = { backgroundColor: '#ffffff', fontFamily: '"DM Sans", -apple-system, BlinkMacSystemFont, Arial, sans-serif', padding: '40px 0' }
const container = { padding: '0 24px', maxWidth: '560px', margin: '0 auto' }
const h1 = { fontSize: '26px', fontWeight: 'bold' as const, color: 'hsl(250, 30%, 12%)', margin: '0 0 12px' }
const subtitle = { fontSize: '15px', color: 'hsl(250, 10%, 46%)', lineHeight: '1.6', margin: '0 0 24px' }
const card = { backgroundColor: 'hsl(256, 50%, 97%)', border: '1px solid hsl(256, 30%, 90%)', borderRadius: '12px', padding: '18px 22px', margin: '0 0 24px' }
const label = { fontSize: '12px', fontWeight: '600' as const, color: 'hsl(256, 65%, 45%)', textTransform: 'uppercase' as const, letterSpacing: '0.04em', margin: '0 0 4px' }
const value = { fontSize: '15px', color: 'hsl(250, 30%, 18%)', margin: '0 0 14px' }
const mono = { fontSize: '15px', color: 'hsl(250, 30%, 18%)', fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace', margin: '0' }
const ctaWrap = { textAlign: 'center' as const, margin: '0 0 20px' }
const button = { backgroundColor: 'hsl(256, 65%, 45%)', color: '#ffffff', fontSize: '15px', fontWeight: '600' as const, borderRadius: '12px', padding: '14px 32px', textDecoration: 'none', display: 'inline-block' }
const tip = { fontSize: '13px', color: 'hsl(250, 10%, 46%)', textAlign: 'center' as const, margin: '0' }
const hr = { borderColor: 'hsl(250, 10%, 90%)', margin: '24px 0' }
const footer = { fontSize: '12px', color: 'hsl(250, 10%, 55%)', textAlign: 'center' as const, margin: '0' }
