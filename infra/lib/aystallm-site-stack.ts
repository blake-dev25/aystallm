import { CfnOutput, Duration, Stack, type StackProps } from 'aws-cdk-lib';
import { Certificate, CertificateValidation } from 'aws-cdk-lib/aws-certificatemanager';
import {
  AllowedMethods,
  CachePolicy,
  Distribution,
  Function as CloudFrontFunction,
  FunctionEventType,
  FunctionRuntime,
  HttpVersion,
  PriceClass,
  ViewerProtocolPolicy
} from 'aws-cdk-lib/aws-cloudfront';
import { S3BucketOrigin } from 'aws-cdk-lib/aws-cloudfront-origins';
import { AaaaRecord, ARecord, HostedZone, RecordTarget } from 'aws-cdk-lib/aws-route53';
import { CloudFrontTarget } from 'aws-cdk-lib/aws-route53-targets';
import { BlockPublicAccess, Bucket, BucketEncryption, ObjectOwnership } from 'aws-cdk-lib/aws-s3';
import { BucketDeployment, CacheControl, Source } from 'aws-cdk-lib/aws-s3-deployment';
import { CfnWebACL } from 'aws-cdk-lib/aws-wafv2';
import type { Construct } from 'constructs';
import { join, resolve } from 'node:path';
import { stageBrotliWasmUnderOriginalKeys } from './stage-brotli-wasm.ts';
import { viewerResponseHeadersFunctionCode } from './viewer-response-headers-function-code.ts';

const SITE_DOMAIN_NAME = 'areyousmarterthanalargelanguagemodel.com';
const SITE_WWW_DOMAIN_NAME = `www.${SITE_DOMAIN_NAME}`;

const RATE_LIMIT_REQUESTS_PER_IP = 2000;
const RATE_LIMIT_EVALUATION_WINDOW_SECONDS = 300;

const PROJECT_ROOT = resolve(import.meta.dirname, '../..');
const SITE_BUILD_DIR = join(PROJECT_ROOT, 'build');
const BROTLI_WASM_STAGING_DIR = join(PROJECT_ROOT, '.tmp/deploy/brotli-wasm');

const IMMUTABLE_ASSETS_KEY_PREFIX = '_app/immutable/';
const LEGAL_KEY_PREFIX = 'legal/';
const PRECOMPRESSED_COPY_PATTERNS = ['*.br', '*.gz'];

const PAGE_CACHE_CONTROL = CacheControl.fromString(
  'public, max-age=0, must-revalidate, s-maxage=86400'
);
const IMMUTABLE_CACHE_CONTROL = CacheControl.fromString('public, max-age=31536000, immutable');
const DEPLOYMENT_MEMORY_LIMIT_MIB = 1024;

const NOT_FOUND_PAGE_PATH = '/404.html';
const NOT_FOUND_CACHE_DURATION = Duration.minutes(5);
const MISSING_OBJECT_STATUS_CODES = [403, 404];

export type AystallmSiteStackProps = StackProps & {
  siteHostedZoneId: string;
};

export class AystallmSiteStack extends Stack {
  constructor(scope: Construct, id: string, props: AystallmSiteStackProps) {
    super(scope, id, props);

    const siteBucket = new Bucket(this, 'SiteBucket', {
      bucketName: `aystallm-www-${this.account}`,
      blockPublicAccess: BlockPublicAccess.BLOCK_ALL,
      encryption: BucketEncryption.S3_MANAGED,
      objectOwnership: ObjectOwnership.BUCKET_OWNER_ENFORCED,
      enforceSSL: true
    });

    const hostedZone = HostedZone.fromHostedZoneAttributes(this, 'SiteHostedZone', {
      hostedZoneId: props.siteHostedZoneId,
      zoneName: SITE_DOMAIN_NAME
    });

    const certificate = new Certificate(this, 'SiteCertificate', {
      domainName: SITE_DOMAIN_NAME,
      subjectAlternativeNames: [SITE_WWW_DOMAIN_NAME],
      validation: CertificateValidation.fromDns(hostedZone)
    });

    const webAcl = new CfnWebACL(this, 'SiteWebAcl', {
      scope: 'CLOUDFRONT',
      defaultAction: { allow: {} },
      visibilityConfig: {
        metricName: 'AystallmSiteWebAcl',
        cloudWatchMetricsEnabled: true,
        sampledRequestsEnabled: false
      },
      rules: [
        {
          name: 'RateLimitPerIp',
          priority: 0,
          action: { block: {} },
          statement: {
            rateBasedStatement: {
              aggregateKeyType: 'IP',
              limit: RATE_LIMIT_REQUESTS_PER_IP,
              evaluationWindowSec: RATE_LIMIT_EVALUATION_WINDOW_SECONDS
            }
          },
          visibilityConfig: {
            metricName: 'AystallmSiteRateLimitPerIp',
            cloudWatchMetricsEnabled: true,
            sampledRequestsEnabled: false
          }
        }
      ]
    });

    const viewerResponseHeadersFunction = new CloudFrontFunction(
      this,
      'ViewerResponseHeadersFunction',
      {
        runtime: FunctionRuntime.JS_2_0,
        code: viewerResponseHeadersFunctionCode()
      }
    );

    const distribution = new Distribution(this, 'SiteDistribution', {
      comment: 'Are You Smarter Than a Large Language Model?',
      defaultRootObject: 'index.html',
      domainNames: [SITE_DOMAIN_NAME, SITE_WWW_DOMAIN_NAME],
      certificate,
      webAclId: webAcl.attrArn,
      httpVersion: HttpVersion.HTTP2_AND_3,
      priceClass: PriceClass.PRICE_CLASS_ALL,
      defaultBehavior: {
        origin: S3BucketOrigin.withOriginAccessControl(siteBucket),
        viewerProtocolPolicy: ViewerProtocolPolicy.REDIRECT_TO_HTTPS,
        allowedMethods: AllowedMethods.ALLOW_GET_HEAD,
        cachePolicy: CachePolicy.CACHING_OPTIMIZED,
        compress: true,
        functionAssociations: [
          {
            function: viewerResponseHeadersFunction,
            eventType: FunctionEventType.VIEWER_RESPONSE
          }
        ]
      },
      errorResponses: MISSING_OBJECT_STATUS_CODES.map((httpStatus) => ({
        httpStatus,
        responseHttpStatus: 404,
        responsePagePath: NOT_FOUND_PAGE_PATH,
        ttl: NOT_FOUND_CACHE_DURATION
      }))
    });

    const distributionAliasTarget = RecordTarget.fromAlias(new CloudFrontTarget(distribution));
    for (const [idPrefix, recordName] of [
      ['Apex', SITE_DOMAIN_NAME],
      ['Www', SITE_WWW_DOMAIN_NAME]
    ] as const) {
      new ARecord(this, `${idPrefix}ARecord`, {
        zone: hostedZone,
        recordName,
        target: distributionAliasTarget
      });
      new AaaaRecord(this, `${idPrefix}AaaaRecord`, {
        zone: hostedZone,
        recordName,
        target: distributionAliasTarget
      });
    }

    const immutableAssetsDeployment = new BucketDeployment(this, 'ImmutableAssetsDeployment', {
      sources: [
        Source.asset(join(SITE_BUILD_DIR, IMMUTABLE_ASSETS_KEY_PREFIX), {
          exclude: [...PRECOMPRESSED_COPY_PATTERNS, '*.wasm']
        })
      ],
      destinationBucket: siteBucket,
      destinationKeyPrefix: IMMUTABLE_ASSETS_KEY_PREFIX,
      cacheControl: [IMMUTABLE_CACHE_CONTROL],
      prune: false,
      memoryLimit: DEPLOYMENT_MEMORY_LIMIT_MIB
    });

    stageBrotliWasmUnderOriginalKeys(SITE_BUILD_DIR, BROTLI_WASM_STAGING_DIR);
    const brotliWasmDeployment = new BucketDeployment(this, 'BrotliWasmDeployment', {
      sources: [Source.asset(BROTLI_WASM_STAGING_DIR)],
      destinationBucket: siteBucket,
      contentEncoding: 'br',
      contentType: 'application/wasm',
      cacheControl: [IMMUTABLE_CACHE_CONTROL],
      prune: false,
      memoryLimit: DEPLOYMENT_MEMORY_LIMIT_MIB
    });

    const legalMarkdownDeployment = new BucketDeployment(this, 'LegalMarkdownDeployment', {
      sources: [
        Source.asset(join(SITE_BUILD_DIR, LEGAL_KEY_PREFIX), {
          exclude: PRECOMPRESSED_COPY_PATTERNS
        })
      ],
      destinationBucket: siteBucket,
      destinationKeyPrefix: LEGAL_KEY_PREFIX,
      contentType: 'text/markdown; charset=utf-8',
      cacheControl: [PAGE_CACHE_CONTROL]
    });

    const pagesDeployment = new BucketDeployment(this, 'PagesDeployment', {
      sources: [
        Source.asset(SITE_BUILD_DIR, {
          exclude: [...PRECOMPRESSED_COPY_PATTERNS, '_app/immutable', 'legal']
        })
      ],
      destinationBucket: siteBucket,
      exclude: [`${IMMUTABLE_ASSETS_KEY_PREFIX}*`, `${LEGAL_KEY_PREFIX}*`],
      cacheControl: [PAGE_CACHE_CONTROL],
      distribution,
      distributionPaths: ['/*']
    });
    pagesDeployment.node.addDependency(
      immutableAssetsDeployment,
      brotliWasmDeployment,
      legalMarkdownDeployment
    );

    new CfnOutput(this, 'SiteBucketName', { value: siteBucket.bucketName });
    new CfnOutput(this, 'DistributionId', { value: distribution.distributionId });
    new CfnOutput(this, 'DistributionUrl', {
      value: `https://${distribution.distributionDomainName}`
    });
    new CfnOutput(this, 'DistributionArn', { value: distribution.distributionArn });
    new CfnOutput(this, 'WebAclArn', { value: webAcl.attrArn });
    new CfnOutput(this, 'HostedZoneArn', { value: hostedZone.hostedZoneArn });
  }
}
