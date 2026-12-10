# Privacy Policy

**Last updated:** December 10, 2026

## The short version

When you play Are You Smarter Than a Large Language Model? (the
"Site"), your answers, scores, and the model's answers stay in your
browser. We don't receive them or get a report if the game crashes.
The Site has no accounts, ads, cookies, or tracking.

Amazon CloudFront and AWS WAF process request information to deliver
and protect the Site, and Hugging Face receives requests for model files. If you email us,
we receive what you send.

## Who we are and the scope of this Policy

The Site is operated by Blake Dev LLC. This Policy applies to the Site
and to support communications about it.

Contact: contact@blake-dev.net

## Data stored in your browser

The Site stores the following data in your browser. None of it is sent
to Blake Dev LLC or to anyone else.

| Data | Storage location |
|---|---|
| Downloaded model files, so you do not have to download a model again | Cache Storage under `aystallm-model-cache` |
| Your "Show LLM Token Scores" setting | `localStorage` under `aystallm:llm-token-score-display` |
| Your progress in the current quiz, so you can resume after reloading | `sessionStorage` under `aystallm:quiz-progress` |
| Crash detection markers, so the Site can warn you if a model crashed the page | `sessionStorage` under `aystallm:active-model` and `aystallm:crashed-models` |

`sessionStorage` is cleared when you close the tab. You can delete
saved models from the Site's Settings menu, and you can clear all of
the Site's data at any time with your browser's site-data controls.

To choose how to run a model and to warn you about memory, the Site
reads device information your browser reports, such as approximate
memory and graphics support. This information is used only in your
browser and is not stored or sent anywhere.

## Model downloads from Hugging Face

When you start a quiz with a model that is not already saved in your
browser, your browser downloads the model files directly from Hugging
Face (huggingface.co). To deliver those files, Hugging Face
necessarily processes request metadata such as your IP address, user
agent, the referring site, and the files requested. Hugging Face
processes this data under its own privacy policy
(https://huggingface.co/privacy). No quiz content is sent to Hugging
Face.

For people in the EEA or UK, the legal basis for directing your
browser to Hugging Face is our legitimate interest in providing the
game you start.

## Website delivery through Amazon CloudFront and AWS WAF

The Site is delivered through Amazon CloudFront. To serve and secure a
request, CloudFront necessarily processes request metadata such as an
IP address, timestamp, requested path, user agent, and approximate
geographic information derived from the request.

Requests to the Site also pass through AWS WAF, a web application
firewall. AWS WAF inspects each request's metadata, such as the IP
address, headers, and requested path, to block malicious traffic and
to enforce a rate limit that temporarily blocks an IP address sending
an unusually high number of requests.

Blake Dev LLC does not enable AWS WAF request logging or sampled
requests for the Site, so no per-request AWS WAF records are kept.
AWS WAF provides only aggregate counts of allowed and blocked
requests.

Blake Dev LLC does not enable CloudFront standard access logs or
real-time logs for the Site and therefore does not receive or retain
per-request CloudFront log records through those features. CloudFront
provides aggregate viewer reports, such as country, browser, and
operating-system distributions, for a rolling 60-day period. Blake Dev
LLC uses those aggregate reports and the AWS WAF request counts only to deliver, maintain, secure,
and understand the general operation of the Site, not for advertising
or cross-site tracking.

For people in the EEA or UK, the legal basis for this processing is
our legitimate interest in delivering, securing, and maintaining the
Site. You may object to processing based on legitimate interests by
contacting us. CloudFront operates a global network, so request data
may be processed outside your country. Amazon Web Services offers
contractual transfer safeguards, including the European Commission's
Standard Contractual Clauses and the UK International Data Transfer
Addendum, where applicable.

Amazon Web Services acts as a service provider that processes this
data to provide CloudFront and AWS WAF. Its own privacy notice
(https://aws.amazon.com/privacy/) also applies to its operations.

## Links to other sites

The Site links to other sites, such as Hugging Face model pages and X.
Those sites are governed by their own privacy policies once you follow
a link.

## Communications

If you contact Blake Dev LLC, we receive the information you choose to
provide. This may include your email address, name, message,
attachments, and ordinary message metadata. We use communications data
to respond to you, address security or legal matters, and improve the
Site. For people in the EEA or UK, the legal basis is our legitimate
interest in supporting and securing the Site, or compliance with a
legal obligation, as applicable.

Our email provider processes communications on our behalf and may
process data in countries other than your own. We retain
communications for as long as reasonably needed to respond, resolve
the matter, and maintain security or legal records.

Please do not send sensitive information that is not needed for your
request.

## What Blake Dev LLC does not operate or use

The Site does not provide user accounts, payment processing, an
application backend, gameplay analytics, advertising, tracking pixels, or
fingerprinting. Blake Dev LLC does not sell personal information or
share personal information for cross-context behavioral advertising.

The Site does not set cookies. It uses the browser storage listed
above only to provide features you use, never to track you, and that
storage is never sent over the network.

## Legal disclosures

We may preserve or disclose information that Blake Dev LLC actually
possesses if we reasonably believe doing so is necessary to comply
with law, legal process, or a valid government request; protect the
rights, property, or safety of users, Blake Dev LLC, or others;
investigate fraud, abuse, or security incidents; or enforce our
agreements.

Because quiz data never leaves your browser, we have none to disclose.
Third-party services such as
Hugging Face and Amazon Web Services may separately receive legal
demands for data they hold.

## Children

The Site is intended for a general audience. Blake Dev LLC does not
knowingly collect personal information from children. Quiz data stays
in the browser for every player. If you believe a child has sent us
personal information, for example by email, contact us and we will
delete it.

## Your privacy rights

### Browser data

You directly control the data the Site stores, because it is stored
only in your browser. Delete saved models from the Site's Settings
menu, or clear all of the Site's data with your browser's site-data
controls.

### EEA and UK

If EEA or UK data-protection law applies, you may have rights to
request access, correction, deletion, restriction, or portability of
personal data Blake Dev LLC holds, and to object to processing based
on legitimate interests. You may also lodge a complaint with your
local supervisory authority.

Blake Dev LLC does not use personal data it receives to make decisions
based solely on automated processing that produce legal or similarly
significant effects, and it does not perform profiling with that data.

### California

To the extent California privacy law applies to Blake Dev LLC or a
particular request, California residents may have rights to know,
access, correct, or delete covered personal information and to receive
information about its collection and disclosure. Blake Dev LLC does
not sell personal information or share it for cross-context behavioral
advertising and has not done so during the preceding 12 months. We
will not discriminate against you for exercising an applicable privacy
right.

To exercise a right that applies to information held by Blake Dev LLC,
email contact@blake-dev.net. We may need information sufficient to
verify the request and may retain a record of the request as required
or permitted by law. For data held only by a third party, direct the
request to that party.

## Security

The Site is served over HTTPS. To report a security issue, email
security@blake-dev.net.

## Changes to this Policy

We may update this Policy as the Site or legal requirements change. We
will post the revised Policy with a new "Last updated" date.

## Contact

For privacy questions or requests, email contact@blake-dev.net.
