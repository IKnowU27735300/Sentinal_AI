export default function handler(req, res) {
  res.setHeader('Content-Type', 'application/json');
  res.status(200).json([
    { id: 'prod-alpha', name: 'Production-Alpha', region: 'us-east-1', provider: 'AWS', status: 'active', isCurrent: true },
    { id: 'staging-eu', name: 'Staging-EU', region: 'europe-west3', provider: 'GCP', status: 'healthy', isCurrent: false },
    { id: 'dr-us-west', name: 'DR-Standby-US-West', region: 'us-west-2', provider: 'AWS', status: 'standby', isCurrent: false },
  ]);
}
