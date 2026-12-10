import { FunctionCode } from 'aws-cdk-lib/aws-cloudfront';

const VIEWER_RESPONSE_HEADERS: Record<string, string> = {
  'cross-origin-opener-policy': 'same-origin',
  'cross-origin-embedder-policy': 'require-corp',
  'strict-transport-security': 'max-age=63072000',
  'x-content-type-options': 'nosniff',
  'x-frame-options': 'DENY',
  'referrer-policy': 'strict-origin-when-cross-origin'
};

export function viewerResponseHeadersFunctionCode(): FunctionCode {
  return FunctionCode.fromInline(`var viewerResponseHeaders = ${JSON.stringify(VIEWER_RESPONSE_HEADERS)};

function handler(event) {
  var responseHeaders = event.response.headers;
  for (var name in viewerResponseHeaders) {
    responseHeaders[name] = { value: viewerResponseHeaders[name] };
  }
  return event.response;
}
`);
}
