import { App } from 'aws-cdk-lib';
import { AystallmSiteStack } from '../lib/aystallm-site-stack.ts';

function requireEnvironmentVariable(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`${name} must be set in infra/.env (see infra/.env.example)`);
  }
  return value;
}

const app = new App();

new AystallmSiteStack(app, 'AystallmSite', {
  env: { account: requireEnvironmentVariable('AWS_ACCOUNT_ID'), region: 'us-east-1' },
  siteHostedZoneId: requireEnvironmentVariable('SITE_HOSTED_ZONE_ID')
});
