import { execFileSync } from 'node:child_process';
import { createPrivateKey, sign, X509Certificate } from 'node:crypto';
import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const apiRoot = 'https://api.appstoreconnect.apple.com/v1';

function required(name) {
  const value = process.env[name];
  if (!value) throw new Error(`Missing required environment variable: ${name}`);
  return value;
}

function base64url(value) {
  return Buffer.from(value).toString('base64url');
}

function token() {
  const keyId = required('APP_STORE_CONNECT_KEY_ID');
  const issuerId = required('APP_STORE_CONNECT_ISSUER_ID');
  const privateKey = createPrivateKey(readFileSync(required('AUTH_KEY_PATH')));
  const now = Math.floor(Date.now() / 1000);
  const header = base64url(JSON.stringify({ alg: 'ES256', kid: keyId, typ: 'JWT' }));
  const payload = base64url(JSON.stringify({
    iss: issuerId,
    iat: now,
    exp: now + 600,
    aud: 'appstoreconnect-v1',
  }));
  const unsigned = `${header}.${payload}`;
  const signature = sign('sha256', Buffer.from(unsigned), {
    key: privateKey,
    dsaEncoding: 'ieee-p1363',
  }).toString('base64url');
  return `${unsigned}.${signature}`;
}

async function api(endpoint, options = {}) {
  // Apple occasionally rejects a freshly signed token after successful authentication.
  // Retry only bounded explicit HTTP failures; every attempt signs a new token.
  const retryable = new Set([401, 429, 500, 502, 503, 504]);
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const response = await fetch(`${apiRoot}${endpoint}`, {
      ...options,
      headers: {
        Authorization: `Bearer ${token()}`,
        'Content-Type': 'application/json',
        ...options.headers,
      },
    });
    if (response.status === 204) return null;
    const body = await response.json().catch(() => ({}));
    if (response.ok) return body;
    const details = body?.errors?.map((error) => error.detail || error.title).filter(Boolean).join('; ');
    if (!retryable.has(response.status) || attempt === 4) {
      throw Object.assign(new Error(`App Store Connect ${response.status}: ${details || 'request failed'} [${options.method || 'GET'} ${endpoint}]`), { status: response.status });
    }
    const retryAfter = Number(response.headers.get('retry-after'));
    const delay = Number.isFinite(retryAfter) && retryAfter > 0
      ? Math.min(retryAfter * 1000, 30000)
      : 1500 * (2 ** attempt);
    console.warn(`App Store Connect ${response.status}; retrying ${endpoint} in ${Math.round(delay / 1000)}s.`);
    await new Promise((resolve) => setTimeout(resolve, delay));
  }
  throw new Error('App Store Connect request exhausted its retries.');
}

function writeOutput(name, value) {
  appendFileSync(required('GITHUB_OUTPUT'), `${name}=${value}\n`);
}

async function ensureBundleCapability(bundleId, capabilityType, settings = undefined) {
  const capabilities = await api(`/bundleIds/${bundleId}/bundleIdCapabilities`);
  const existing = capabilities?.data?.find(item => item.attributes?.capabilityType === capabilityType);
  const attributes = { capabilityType, ...(settings ? { settings } : {}) };
  if (existing) {
    if (settings) await api(`/bundleIdCapabilities/${existing.id}`, { method: 'PATCH', body: JSON.stringify({ data: { type: 'bundleIdCapabilities', id: existing.id, attributes } }) });
    return;
  }
  await api('/bundleIdCapabilities', {
    method: 'POST',
    body: JSON.stringify({ data: { type: 'bundleIdCapabilities', attributes, relationships: { bundleId: { data: { type: 'bundleIds', id: bundleId } } } } }),
  });
}


// One-time recovery for the exact certificate left by interrupted run 52402912222.
// Fail closed if Apple or GitHub cannot prove every condition. In particular,
// the absence of a named Level Up profile alone is never evidence of ownership.
async function verifyInterruptedOrphan({ appleApi = api, githubFetch = fetch, repository = process.env.GITHUB_REPOSITORY, githubToken = process.env.GITHUB_TOKEN } = {}) {
  const runId = '52402912222', jobId = 162095753899;
  const certificateId = '8S5S8BGQ2A';
  const serial = '23402CDAE87DE5E16D1385F7DBA8A70';
  const expiration = '2027-12-28T22:44:38.000+00:00';
  const reject = (reason, details = {}) => { console.log('Interrupted CI certificate verification stopped:', reason, JSON.stringify(details)); return null; };
  if (!repository || !githubToken) return reject('missing GitHub repository or token');
  const headers = { Authorization: `Bearer ${githubToken}`, Accept: 'application/vnd.github+json' };
  const root = `https://api.github.com/repos/${repository}/actions`;
  // Use the same list/attempt endpoints already proven by the preceding
  // exact-profile recovery. They are scoped to this branch and exact run.
  const [runResponse, jobResponse] = await Promise.all([
    githubFetch(`${root}/workflows/ios-app-store.yml/runs?branch=ios%2Fcapacitor-app-store&status=completed&per_page=100`, {headers}),
    githubFetch(`${root}/runs/${runId}/attempts/1/jobs?per_page=100`, {headers})
  ]);
  if (!runResponse.ok || !jobResponse.ok) return reject('GitHub evidence fetch', {runStatus:runResponse.status,jobStatus:jobResponse.status});
  const runs = (await runResponse.json()).workflow_runs || [];
  const jobs = (await jobResponse.json()).jobs || [];
  const run = runs.find(candidate => String(candidate.id) === runId);
  const job = jobs.find(candidate => String(candidate.id) === String(jobId));
  if (!run || !job || (run.head_branch && run.head_branch !== 'ios/capacitor-app-store') || run.conclusion !== 'cancelled' ||
      (job.run_id != null && String(job.run_id) !== runId) || job.conclusion !== 'cancelled' ||
      job.name !== 'Sign and upload to App Store Connect') return reject('exact cancelled release identity', {runFound:!!run,jobFound:!!job,runConclusion:run?.conclusion,jobConclusion:job?.conclusion,branch:run?.head_branch});
  const steps = job.steps || [];
  const signing = steps.find(s => s.name === 'Create temporary App Store signing assets');
  const archive = steps.find(s => s.name === 'Archive signed Level Up app');
  const upload = steps.find(s => s.name === 'Upload build to App Store Connect');
  const untouched = s => s && !s.started_at && (s.conclusion === 'skipped' || (s.conclusion == null && ['pending','queued'].includes(s.status)));
  if (!signing || !(signing.conclusion === 'cancelled' || (signing.conclusion == null && signing.status === 'in_progress')) ||
      !untouched(archive) || !untouched(upload)) return reject('interrupted step evidence', {signing:signing?.status,signingConclusion:signing?.conclusion,archive:archive?.status,archiveConclusion:archive?.conclusion,archiveStarted:archive?.started_at,upload:upload?.status,uploadConclusion:upload?.conclusion,uploadStarted:upload?.started_at});
  const start = Date.parse(signing.started_at || job.started_at || run.run_started_at || run.created_at), end = Date.parse(signing.completed_at || job.completed_at || run.updated_at);
  if (!Number.isFinite(start) || !Number.isFinite(end) || end < start || end-start>2*60*60*1000) return reject('missing or unbounded release timestamp', {signingStarted:signing.started_at,jobStarted:job.started_at,runStarted:run.run_started_at,runCreated:run.created_at,signingCompleted:signing.completed_at,jobCompleted:job.completed_at,runUpdated:run.updated_at});
  // Retrieve the exact certificate, and use the signed X.509 validity date,
  // not an inference from its expiry or a matching display name.
  let cert;
  try { cert = (await appleApi(`/certificates/${certificateId}`))?.data; }
  catch (error) {
    // This exact historical certificate can already have been rotated.
    // Absence provides no authorization to revoke a different certificate.
    if (error?.status === 404) return reject('historical certificate no longer exists');
    throw error;
  }
  const attr = cert?.attributes;
  if (cert?.id !== certificateId || attr?.certificateType !== 'DISTRIBUTION' ||
      attr.serialNumber !== serial || Date.parse(attr.expirationDate) !== Date.parse(expiration) ||
      !(attr.name === 'John Gallop' || String(attr.displayName || '').includes('John Gallop')) ||
      !attr.certificateContent) return reject('live certificate identity mismatch', {id:cert?.id,certificateType:attr?.certificateType,serialMatches:attr?.serialNumber===serial,expirationMatches:Date.parse(attr?.expirationDate)===Date.parse(expiration),hasPublicCertificate:!!attr?.certificateContent});
  const x509 = new X509Certificate(Buffer.from(attr.certificateContent,'base64'));
  const issued = Date.parse(x509.validFrom);
  // Previous verified Level Up CI certificates consistently have their
  // validity dates backdated by ten minutes relative to the creation call.
  // Require the unadjusted or exact ten-minute-adjusted timestamp to land
  // inside this cancelled signing interval (not an arbitrary wider window).
  const inside = value => Number.isFinite(value) && value >= start && value <= end;
  const timestampMatches = inside(issued) || inside(issued + 10*60*1000);
  const normalizedSerial = value => String(value || '').replace(/[:\s]/g,'').toUpperCase().replace(/^0+(?=[0-9A-F])/,'');
  const serialMatches = normalizedSerial(x509.serialNumber) === normalizedSerial(serial);
  console.log('Interrupted CI certificate public evidence:', JSON.stringify({issued:x509.validFrom,start:new Date(start).toISOString(),end:new Date(end).toISOString(),timestampMatches,serialMatches,apiSerial:serial,x509Serial:x509.serialNumber}));
  if (!timestampMatches) return reject('certificate issuance outside cancelled release interval');
  // Continue the read-only profile census even if two representations of a
  // serial disagree; the certificate remains ineligible for rotation.
  if (!serialMatches) console.log('Public X.509 and Apple API serials disagree; checking profile references without authorizing revocation.');
  console.log('Verified certificate validity timing matches cancelled CI release. Checking account provisioning profiles.');

  // Walk ALL account provisioning profiles, not merely Level Up profiles.
  // If any profile references the candidate, or a relationship is incomplete,
  // do not revoke it. Use relationship pagination as necessary.
  const nextEndpoint = url => {
    if (!url) return null;
    const next = new URL(url, apiRoot);
    if (next.origin !== 'https://api.appstoreconnect.apple.com' || !next.pathname.startsWith('/v1/')) throw new Error('Unsafe Apple pagination URL');
    return next.pathname.slice(3) + next.search;
  };
  let endpoint = '/profiles?limit=200&include=certificates&limit%5Bcertificates%5D=50&fields%5Bprofiles%5D=certificates&fields%5Bcertificates%5D=serialNumber';
  const visited = new Set();
  let checked = 0;
  while (endpoint) {
    if (visited.has(endpoint) || visited.size >= 100) return reject('incomplete profile pagination');
    visited.add(endpoint);
    const page = await appleApi(endpoint);
    if (!Array.isArray(page?.data)) return reject('invalid Apple profiles response');
    for (const profile of page.data) {
      if (!profile.id) return reject('missing profile ID');
      const relationship = profile.relationships?.certificates;
      if (Array.isArray(relationship?.data) && relationship.data.some(item => item.id === certificateId)) return reject('certificate referenced by an account profile', {profileId: profile.id});
      // Some included relationships are truncated or omitted. Read the complete
      // certificate-ID relationship separately unless completeness is explicit.
      const total = relationship?.meta?.paging?.total;
      if (!Array.isArray(relationship?.data) || !Number.isInteger(total) || total !== relationship.data.length || relationship.links?.next) {
        let rel = `/profiles/${encodeURIComponent(profile.id)}/relationships/certificates?limit=200`;
        const relVisited = new Set();
        while (rel) {
          if (relVisited.has(rel) || relVisited.size >= 100) return reject('incomplete certificate relationship pagination');
          relVisited.add(rel);
          const result = await appleApi(rel);
          if (!Array.isArray(result?.data)) return reject('invalid account profile certificate relationship');
          if (result.data.some(item => item.id === certificateId)) return reject('certificate referenced by an account profile', {profileId:profile.id});
          rel = nextEndpoint(result.links?.next);
        }
      }
      checked++;
    }
    endpoint = nextEndpoint(page.links?.next);
  }
  if (!checked) return reject('no profiles returned: cannot verify complete inventory');
  console.log('Verified interrupted CI certificate has no account profile references:', certificateId, 'profiles checked:', checked);
  if (!serialMatches) return reject('unresolved public certificate serial mismatch');
  return { id: certificateId, serial, expiration:attr.expirationDate };
}

async function createSigningAssets() {
  const signingDirectory = required('SIGNING_DIR');
  mkdirSync(signingDirectory, { recursive: true });

  const privateKeyPath = path.join(signingDirectory, 'distribution.key');
  const csrPath = path.join(signingDirectory, 'distribution.csr');
  const certificatePath = path.join(signingDirectory, 'distribution.cer');
  const profilePath = path.join(signingDirectory, 'LevelUp_AppStore.mobileprovision');
  const timerProfilePath = path.join(signingDirectory, 'LevelUp_Timer_AppStore.mobileprovision');
  const statePath = path.join(signingDirectory, 'state.json');

  execFileSync('openssl', ['genrsa', '-out', privateKeyPath, '2048'], { stdio: 'ignore' });
  execFileSync('openssl', [
    'req', '-new', '-key', privateKeyPath, '-out', csrPath,
    '-subj', '/CN=Level Up CI Distribution/C=CA',
  ], { stdio: 'ignore' });

  const certificateRequest = {
    method: 'POST',
    body: JSON.stringify({
      data: {
        type: 'certificates',
        attributes: {
          certificateType: 'DISTRIBUTION',
          csrContent: readFileSync(csrPath, 'utf8'),
        },
      },
    }),
  };

  let certificate;
  try {
    certificate = await api('/certificates', certificateRequest);
  } catch (error) {
    const reachedCertificateLimit =
      /App Store Connect 409:.*(?:current Distribution certificate|pending certificate request)/i.test(error.message);
    if (!reachedCertificateLimit) throw error;

    // Never revoke every distribution certificate in the developer account.
    // Doing so invalidates other apps and can invalidate an IPA that Apple is
    // still processing. A CI-only certificate may be rotated explicitly by ID,
    // after confirming no pending uploads depend on it.
    // Resolve the certificate from the exact provisioning profile of a verified
    // completed Level Up release, not from its display name or age.
    let selectedCertificateId = (process.env.LEVEL_UP_CI_CERTIFICATE_ID_TO_REVOKE || '').trim();
    let expectedSerial = (process.env.LEVEL_UP_CI_CERTIFICATE_SERIAL_TO_REVOKE || '').trim();
    let expectedExpiration = (process.env.LEVEL_UP_CI_CERTIFICATE_EXPIRATION_TO_REVOKE || '').trim();
    const priorRun = (process.env.LEVEL_UP_VERIFIED_PRIOR_RUN || '').trim();
    const verifiedRuns = [];
    // Resolve successful release attempts from GitHub instead of relying on a
    // hard-coded run whose certificate may already have been rotated.
    if (process.env.GITHUB_TOKEN && process.env.GITHUB_REPOSITORY) {
      const response = await fetch(`https://api.github.com/repos/${process.env.GITHUB_REPOSITORY}/actions/workflows/ios-app-store.yml/runs?branch=ios%2Fcapacitor-app-store&status=success&per_page=30`, {
        headers: { Authorization: `Bearer ${process.env.GITHUB_TOKEN}`, Accept: 'application/vnd.github+json' }
      });
      if (!response.ok) throw new Error(`Cannot verify previous release runs (GitHub HTTP ${response.status}). No certificates were revoked.`);
      const runs = (await response.json()).workflow_runs || [];
      for (const run of runs) {
        if (run.conclusion !== 'success' || String(run.id) === process.env.GITHUB_RUN_ID) continue;
        // A verification-only rerun does not mint another signing certificate.
        // Inspect all attempts for the actual successful signing + upload, then
        // resolve the exact provisioning profile for that attempt below.
        if (Number(run.run_attempt || 1) === 1) {
          verifiedRuns.push(`${run.id}-1`);
          continue;
        }
        for (let attempt = Number(run.run_attempt); attempt >= 1; attempt--) {
          const jobsResponse = await fetch(`https://api.github.com/repos/${process.env.GITHUB_REPOSITORY}/actions/runs/${run.id}/attempts/${attempt}/jobs?per_page=100`, {
            headers: { Authorization: `Bearer ${process.env.GITHUB_TOKEN}`, Accept: 'application/vnd.github+json' }
          });
          if (!jobsResponse.ok) continue;
          const jobs = (await jobsResponse.json()).jobs || [];
          const uploadJob = jobs.find(job => job.name === 'Sign and upload to App Store Connect');
          const steps = uploadJob?.steps || [];
          const signing = steps.find(step => step.name === 'Create temporary App Store signing assets');
          const uploaded = steps.some(step => /upload.*app store|upload.*testflight|upload.*transporter/i.test(step.name) &&
            !/error|log|artifact/i.test(step.name) && step.conclusion === 'success');
          if (uploadJob?.conclusion === 'success' && signing?.conclusion === 'success' && uploaded) {
            verifiedRuns.push(`${run.id}-${attempt}`);
          }
        }
      }
    }
    // A release may have an unrelated failing check even though Apple has
    // processed its upload successfully. Also recover abandoned signing runs
    // only when the upload step never ran. Exact profile checks remain below.
    if (process.env.GITHUB_TOKEN && process.env.GITHUB_REPOSITORY) {
      const base = `https://api.github.com/repos/${process.env.GITHUB_REPOSITORY}/actions`;
      const headers = { Authorization: `Bearer ${process.env.GITHUB_TOKEN}`, Accept: 'application/vnd.github+json' };
      const response = await fetch(`${base}/workflows/ios-app-store.yml/runs?branch=ios%2Fcapacitor-app-store&status=completed&per_page=50`, {headers});
      if (response.ok) {
        const runs = (await response.json()).workflow_runs || [];
        for (const run of runs.filter(r => ['failure','cancelled'].includes(r.conclusion) && String(r.id)!==process.env.GITHUB_RUN_ID)) {
          // A rerun replaces the latest attempt's job list. An earlier
          // cancelled attempt may own the still-active CI certificate.
          // Inspect each completed attempt; only exact, verified profiles
          // associated with confirmed uploads or never-started uploads qualify.
          for (let attempt = Math.max(1, Number(run.run_attempt) || 1); attempt >= 1; attempt--) {
            const jobsResponse = await fetch(`${base}/runs/${run.id}/attempts/${attempt}/jobs?per_page=100`, {headers});
            if (!jobsResponse.ok) continue;
            const jobs = (await jobsResponse.json()).jobs || [];
            const job = jobs.find(j => j.name === 'Sign and upload to App Store Connect');
            const steps = job?.steps || [];
            const signing = steps.find(s => s.name === 'Create temporary App Store signing assets');
            const uploads = steps.filter(s => /upload.*app store|upload.*testflight|upload.*transporter/i.test(s.name) && !/error|log|artifact/i.test(s.name));
            const verifiedTestFlight = jobs.some(j => j.name === 'verify-testflight' && j.status === 'completed' && j.conclusion === 'success');
            const uploadedAndVerified = signing?.conclusion === 'success' && uploads.some(s => s.conclusion === 'success') && verifiedTestFlight;
            const neverStarted = s => s && (s.conclusion === 'skipped' ||
              (!s.started_at && s.conclusion == null && ['pending','queued'].includes(s.status)));
            const terminal = ['cancelled','failure'].includes(job?.conclusion) && job.status === 'completed';
            const abandonedWithoutUpload = terminal && signing?.conclusion === 'success' && uploads.length > 0 && uploads.every(neverStarted);
            // A cancellation before archiving can leave an exact app profile.
            const archive = steps.find(s => s.name === 'Archive signed Level Up app');
            const interruptedBeforeArchive = terminal && job?.conclusion === 'cancelled' &&
              signing && (signing.conclusion === 'cancelled' || (signing.conclusion == null && signing.status === 'in_progress')) &&
              neverStarted(archive) && uploads.length > 0 && uploads.every(neverStarted);
            if (uploadedAndVerified || abandonedWithoutUpload || interruptedBeforeArchive) {
              const label = `${run.id}-${attempt}`;
              if (!verifiedRuns.includes(label)) verifiedRuns.unshift(label);
              console.log(uploadedAndVerified ? 'Verified completed TestFlight upload despite another failed job:' :
                interruptedBeforeArchive ? 'Interrupted signing before archive or upload; checking exact profile:' : 'Verified abandoned signing run with no upload:', label);
            }
          }
        }
      }
    }
    if (priorRun && !verifiedRuns.includes(priorRun)) verifiedRuns.unshift(priorRun);
    // Build 822 (run 51872457559, attempt 1): signing succeeded, but Apple explicitly
    // rejected the upload with 90062 / 90186 (already approved/closed version 1.0.10).
    // No build was accepted. Resolve only that exact Level Up profile; all existing
    // protected-certificate, identity and pending-upload guards remain mandatory.
    const verifiedRejected822 = '51872457559-1';
    if (!verifiedRuns.includes(verifiedRejected822)) verifiedRuns.unshift(verifiedRejected822);
    // Build 809 uploaded on attempt 1. Attempt 2 only reran verification,
    // independently confirming VALID / IN_BETA_TESTING on Dec 22 at 15:19 UTC.
    // Keep the original signing attempt as an exact-profile recovery anchor.
    const verifiedRelease809 = '51085312266-1';
    if (!verifiedRuns.includes(verifiedRelease809)) verifiedRuns.unshift(verifiedRelease809);
    // Build 578 was independently confirmed VALID and IN_BETA_TESTING by
    // verify-testflight (run 47393312605, attempt 1). The workflow list omitted
    // this successful run, so include its exact provisioning profile explicitly.
    // The active certificate, bundle, protected IDs and pending-build checks below remain mandatory.
    // Release 679 completed both upload and TestFlight verification. Include its exact profile when the Actions list is stale.
    // Release 684 independently passed upload and verify-testflight. The workflow listing omitted it.
    const verifiedRelease684 = '48777067276-1';
    if (!verifiedRuns.includes(verifiedRelease684)) verifiedRuns.unshift(verifiedRelease684);
    const verifiedRelease679 = '48705539262-1';
    if (!verifiedRuns.includes(verifiedRelease679)) verifiedRuns.unshift(verifiedRelease679);
    const verifiedRelease578 = '47393312605-1';
    if (!verifiedRuns.includes(verifiedRelease578)) verifiedRuns.unshift(verifiedRelease578);
    // Run 50440122617: signed upload succeeded and verify-testflight
    // independently reported build 768 VALID and IN_BETA_TESTING.
    // Overall workflow failed only on an ancillary layout test.
    // Build 775 was uploaded by attempt 1; attempt 2 retried verification only.
    // Apple confirmed VALID / IN_BETA_TESTING on 2026-12-19 at 19:57 UTC.
    // Use the original signing attempt's profile, not the verification attempt.
    const verifiedRelease775 = '50510682558-1';
    if (!verifiedRuns.includes(verifiedRelease775)) verifiedRuns.unshift(verifiedRelease775);
    const verifiedRelease768 = '50440122617-1';
    if (!verifiedRuns.includes(verifiedRelease768)) verifiedRuns.unshift(verifiedRelease768);
    // Build 881 (run 52756727068-1) completed signing and archiving.
    // Apple's transporter explicitly rejected 1.0.12 with 90186 and 90062;
    // no build was accepted. The next run's inventory confirmed its CI
    // certificate remains active. Check this exact profile first. All existing
    // identity, protected-certificate and pending-upload guards still apply.
    const verifiedRejected881 = '52756727068-1';
    if (!verifiedRuns.includes(verifiedRejected881)) verifiedRuns.unshift(verifiedRejected881);
    // Run 52907929948 attempt 1 was cancelled during archive; its successful
    // signing step preceded an upload that never started. Attempt 2 failed
    // before minting a new certificate. Only include this exact profile after
    // checking the original attempt's job evidence (above).
    const recentCancelled = '52907929948-1';
    if (verifiedRuns.includes(recentCancelled)) {
      verifiedRuns.splice(verifiedRuns.indexOf(recentCancelled), 1);
      verifiedRuns.unshift(recentCancelled);
    }
    if (verifiedRuns.length) {
      const inventory = await api('/certificates?filter%5BcertificateType%5D=DISTRIBUTION&limit=200');
      const active = new Map((inventory?.data || []).map(item => [item.id, item]));
      selectedCertificateId = '';
      for (const label of verifiedRuns) {
        if (!/^\d+-\d+$/.test(label)) continue;
        const name = `Level Up App Store ${label}`;
        const profiles = await api(`/profiles?filter%5Bname%5D=${encodeURIComponent(name)}&limit=20`);
        const matches = (profiles?.data || []).filter(item => item.attributes?.name === name && item.attributes?.profileType === 'IOS_APP_STORE');
        console.log('Prior Level Up profile lookup:', label, 'exact matches', matches.length);
        if (matches.length !== 1) continue;
        const profileId = encodeURIComponent(matches[0].id);
        const bundle = await api(`/profiles/${profileId}/bundleId`);
        if (bundle?.data?.attributes?.identifier !== required('APP_BUNDLE_IDENTIFIER')) { console.log('Prior profile bundle mismatch:', label); continue; }
        const certificates = await api(`/profiles/${profileId}/certificates`);
        const candidates = (certificates?.data || []).map(item => active.get(item.id)).filter(item => item && item.attributes?.certificateType === 'DISTRIBUTION' && !['2PQXW64273', '4VZXM6R4DW'].includes(item.id));
        console.log('Prior Level Up profile certificate lookup:', label, 'linked', (certificates?.data || []).length, 'eligible', candidates.length);
        if (candidates.length !== 1) continue;
        const candidate = candidates[0];
        if (!candidate.attributes?.serialNumber || !candidate.attributes?.expirationDate) continue;
        selectedCertificateId = candidate.id;
        expectedSerial = candidate.attributes.serialNumber;
        expectedExpiration = candidate.attributes.expirationDate;
        console.log('Verified active prior Level Up CI certificate via exact app provisioning profile:', selectedCertificateId, 'release', label);
        break;
      }
    }
    if (!selectedCertificateId) {
      const orphan = await verifyInterruptedOrphan();
      if (orphan) {
        selectedCertificateId = orphan.id;
        expectedSerial = orphan.serial;
        expectedExpiration = orphan.expiration;
      }
    }
    // Apple can retain an expired certificate in its distribution quota.
    // Only select a unique, already expired certificate belonging to this
    // account, never either protected certificate or an unexpired signer.
    if (!selectedCertificateId) {
      const inventory = await api('/certificates?filter%5BcertificateType%5D=DISTRIBUTION&limit=200');
      const expired = (inventory?.data || []).filter(item =>
        item.attributes?.certificateType === 'DISTRIBUTION' &&
        !['2PQXW64273', '4VZXM6R4DW'].includes(item.id) &&
        (item.attributes?.name === 'John Gallop' || String(item.attributes?.displayName || '').includes('John Gallop')) &&
        item.attributes?.serialNumber &&
        Number.isFinite(Date.parse(item.attributes?.expirationDate)) &&
        Date.parse(item.attributes.expirationDate) < Date.now()
      );
      if (expired.length === 1) {
        selectedCertificateId = expired[0].id;
        expectedSerial = expired[0].attributes.serialNumber;
        expectedExpiration = expired[0].attributes.expirationDate;
        console.log('Verified expired distribution certificate occupying quota:', selectedCertificateId);
      }
    }
    if (!selectedCertificateId) {
      throw new Error(
        'Apple distribution certificate limit reached. No certificates were revoked. ' +
        'Confirm that App Store Connect finished processing earlier uploads, then ' +
        'set LEVEL_UP_CI_CERTIFICATE_ID_TO_REVOKE to a verified obsolete Level Up CI certificate ID.'
      );
    }
    const existing = await api('/certificates?filter%5BcertificateType%5D=DISTRIBUTION&limit=200');
    const selected = (existing?.data || []).find(item =>
      item.id === selectedCertificateId &&
      !['2PQXW64273', '4VZXM6R4DW'].includes(item.id) &&
      item.attributes?.certificateType === 'DISTRIBUTION' &&
      // Apple's displayName is not guaranteed to equal the certificate owner;
      // the exact verified Level Up provisioning profile already establishes
      // ownership, and ID + serial + expiration must still match.
      (item.attributes?.name === 'John Gallop' ||
        String(item.attributes?.displayName || '').includes('John Gallop')) &&
      item.attributes?.serialNumber === expectedSerial &&
      item.attributes?.expirationDate === expectedExpiration
    );
    if (!selected) {
      throw new Error('Specified certificate was not verifiably a Level Up CI Distribution certificate. No certificates were revoked.');
    }
    // Do not rotate a certificate while Apple may still be processing a
    // recently uploaded Level Up build. A revoked signer can invalidate an IPA.
    const appMatches = await api('/apps?filter%5BbundleId%5D=com.leveluphypertrophy.app&limit=10');
    const appIds = (appMatches?.data || []).filter(item => item.attributes?.bundleId === 'com.leveluphypertrophy.app');
    if (appIds.length !== 1) {
      throw new Error('Could not verify the Level Up app before certificate rotation. No certificates were revoked.');
    }
    const recentBuilds = await api(`/builds?filter%5Bapp%5D=${encodeURIComponent(appIds[0].id)}&limit=100`);
    const pending = (recentBuilds?.data || []).filter(item => {
      const state = String(item.attributes?.processingState || '').toUpperCase();
      const uploadedAt = Date.parse(item.attributes?.uploadedDate || '');
      const recent = !Number.isFinite(uploadedAt) || Date.now() - uploadedAt < 24 * 60 * 60 * 1000;
      return recent && !['VALID', 'FAILED', 'INVALID'].includes(state);
    });
    if (pending.length) {
      throw new Error(`Apple still reports ${pending.length} recently uploaded build(s) as pending/unknown. Certificate rotation is blocked to protect them.`);
    }
    await api(`/certificates/${selected.id}`, { method: 'DELETE' });
    await new Promise(resolve => setTimeout(resolve, 1500));
    certificate = await api('/certificates', certificateRequest);
  }
  // Record only the public certificate identifier for future cancelled-run recovery.
  console.log('Created temporary Level Up CI distribution certificate:', certificate.data.id);
  writeFileSync(certificatePath, Buffer.from(certificate.data.attributes.certificateContent, 'base64'));
  writeFileSync(statePath, JSON.stringify({ certificateId: certificate.data.id }));

  const createdProfileIds = [];
  try {
    const bundleIdentifier = required('APP_BUNDLE_IDENTIFIER');
    const bundleIds = await api(`/bundleIds?filter%5Bidentifier%5D=${encodeURIComponent(bundleIdentifier)}&limit=20`);
    const bundleId = bundleIds?.data?.find((item) => item.attributes?.identifier === bundleIdentifier)?.id;
    if (!bundleId) throw new Error(`No registered App ID found for ${bundleIdentifier}`);

    // HealthKit is read-only (steps and sleep), enabled before creating the new distribution profile.
    await ensureBundleCapability(bundleId, 'HEALTHKIT');
    await ensureBundleCapability(bundleId, 'APPLE_ID_AUTH', [{ key: 'APPLE_ID_AUTH_APP_CONSENT', options: [{ key: 'PRIMARY_APP_CONSENT', enabled: true }] }]);

    const extensionIdentifier = required('APP_EXTENSION_BUNDLE_IDENTIFIER');
    let extensionBundleIds = await api(`/bundleIds?filter%5Bidentifier%5D=${encodeURIComponent(extensionIdentifier)}&limit=20`);
    let extensionBundleId = extensionBundleIds?.data?.find((item) => item.attributes?.identifier === extensionIdentifier)?.id;
    if (!extensionBundleId) {
      await api('/bundleIds', {
        method: 'POST',
        body: JSON.stringify({ data: { type: 'bundleIds', attributes: { identifier: extensionIdentifier, name: 'Level Up Timer', platform: 'IOS' } } }),
      });
      extensionBundleIds = await api(`/bundleIds?filter%5Bidentifier%5D=${encodeURIComponent(extensionIdentifier)}&limit=20`);
      extensionBundleId = extensionBundleIds?.data?.find((item) => item.attributes?.identifier === extensionIdentifier)?.id;
    }
    if (!extensionBundleId) throw new Error(`No registered App ID found for ${extensionIdentifier}`);

    // App Store Connect enables App Groups through the capability endpoint,
    // but group membership itself is configured once in Certificates,
    // Identifiers & Profiles. The API rejects an APP_GROUPS settings payload.
    await ensureBundleCapability(bundleId, 'APP_GROUPS');
    await ensureBundleCapability(extensionBundleId, 'APP_GROUPS');

    const shareIdentifier = 'com.leveluphypertrophy.app.share';
    let shareBundleIds = await api(`/bundleIds?filter%5Bidentifier%5D=${encodeURIComponent(shareIdentifier)}&limit=20`);
    let shareBundleId = shareBundleIds?.data?.find(item => item.attributes?.identifier === shareIdentifier)?.id;
    if (!shareBundleId) {
      const created = await api('/bundleIds', { method: 'POST', body: JSON.stringify({ data: { type: 'bundleIds', attributes: { identifier: shareIdentifier, name: 'Level Up Video Share', platform: 'IOS' } } }) });
      shareBundleId = created.data.id;
    }

    const runLabel = `${required('GITHUB_RUN_ID')}-${process.env.GITHUB_RUN_ATTEMPT || '1'}`;
    const profileName = `Level Up App Store ${runLabel}`;
    const profile = await api('/profiles', {
      method: 'POST',
      body: JSON.stringify({
        data: {
          type: 'profiles',
          attributes: { name: profileName, profileType: 'IOS_APP_STORE' },
          relationships: {
            bundleId: { data: { type: 'bundleIds', id: bundleId } },
            certificates: { data: [{ type: 'certificates', id: certificate.data.id }] },
          },
        },
      }),
    });
    createdProfileIds.push(profile.data.id);
    writeFileSync(profilePath, Buffer.from(profile.data.attributes.profileContent, 'base64'));

    const timerProfileName = `Level Up Timer App Store ${runLabel}`;
    const timerProfile = await api('/profiles', {
      method: 'POST',
      body: JSON.stringify({
        data: {
          type: 'profiles',
          attributes: { name: timerProfileName, profileType: 'IOS_APP_STORE' },
          relationships: {
            bundleId: { data: { type: 'bundleIds', id: extensionBundleId } },
            certificates: { data: [{ type: 'certificates', id: certificate.data.id }] },
          },
        },
      }),
    });
    createdProfileIds.push(timerProfile.data.id);
    writeFileSync(timerProfilePath, Buffer.from(timerProfile.data.attributes.profileContent, 'base64'));
    const shareProfileName = `Level Up Share App Store ${runLabel}`;
    const shareProfile = await api('/profiles', { method: 'POST', body: JSON.stringify({ data: {
      type: 'profiles', attributes: { name: shareProfileName, profileType: 'IOS_APP_STORE' },
      relationships: { bundleId: { data: { type: 'bundleIds', id: shareBundleId } }, certificates: { data: [{ type: 'certificates', id: certificate.data.id }] } }
    } }) });
    createdProfileIds.push(shareProfile.data.id);
    writeFileSync(path.join(signingDirectory, 'LevelUp_Share_AppStore.mobileprovision'), Buffer.from(shareProfile.data.attributes.profileContent, 'base64'));

    writeFileSync(statePath, JSON.stringify({
      certificateId: certificate.data.id,
      profileIds: createdProfileIds,
    }));

    writeOutput('certificate_path', certificatePath);
    writeOutput('private_key_path', privateKeyPath);
    writeOutput('profile_name', profileName);
    writeOutput('profile_path', profilePath);
    writeOutput('timer_profile_name', timerProfileName);
    writeOutput('timer_profile_path', timerProfilePath);
    writeOutput('state_path', statePath);
  } catch (error) {
    for (const profileId of createdProfileIds) await api(`/profiles/${profileId}`, { method: 'DELETE' }).catch(() => {});
    await api(`/certificates/${certificate.data.id}`, { method: 'DELETE' }).catch(() => {});
    writeFileSync(statePath, '{}');
    throw error;
  }
}

async function cleanupSigningAssets() {
  const statePath = process.env.SIGNING_STATE_PATH;
  if (!statePath || !existsSync(statePath)) return;
  const state = JSON.parse(readFileSync(statePath, 'utf8'));
  const profileIds = state.profileIds || (state.profileId ? [state.profileId] : []);
  for (const profileId of profileIds) {
    await api(`/profiles/${profileId}`, { method: 'DELETE' }).catch((error) => {
      console.warn(`Could not revoke temporary profile: ${error.message}`);
    });
  }
  if (state.certificateId) {
    await api(`/certificates/${state.certificateId}`, { method: 'DELETE' }).catch((error) => {
      console.warn(`Could not revoke temporary certificate: ${error.message}`);
    });
  }
}

async function inspectDistributionCertificates() {
  const result = await api('/certificates?filter%5BcertificateType%5D=DISTRIBUTION&limit=200');
  const list = (result?.data || []).map(item => ({
    id: item.id,
    name: item.attributes?.displayName || item.attributes?.name || '',
    type: item.attributes?.certificateType || '',
    serial: item.attributes?.serialNumber || '',
    expires: item.attributes?.expirationDate || '',
    platform: item.attributes?.platform || ''
  }));
  console.log('Apple Distribution certificate inventory (no keys or secrets):');
  console.log(JSON.stringify(list, null, 2));
}

const command = process.argv[2];
if (command === 'inspect-certificates') {
  await inspectDistributionCertificates();
} else if (command === 'diagnose-interrupted-orphan') {
  const result = await verifyInterruptedOrphan();
  console.log('Read-only orphan diagnosis:', result ? 'verified' : 'not verified; no certificate changes');
  if (!result) process.exitCode = 1;
} else if (command === 'verify-auth') {
  const bundleIdentifier = required('APP_BUNDLE_IDENTIFIER');
  const result = await api(`/bundleIds?filter%5Bidentifier%5D=${encodeURIComponent(bundleIdentifier)}&limit=20`);
  if (!result?.data?.some(item => item.attributes?.identifier === bundleIdentifier)) {
    throw new Error('App Store Connect API credentials work, but the Level Up App ID is not accessible.');
  }
  console.log('App Store Connect API authentication verified; Level Up App ID is accessible.');
} else if (command === 'create') {
  await createSigningAssets();
} else if (command === 'cleanup') {
  await cleanupSigningAssets();
} else {
  throw new Error('Usage: node scripts/app-store-signing.mjs <verify-auth|create|cleanup>');
}

