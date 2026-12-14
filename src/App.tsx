import React, { useMemo, useState } from 'react';
import styled from 'styled-components';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

const Page = styled.div`
  max-width: 940px;
  margin: 0 auto;
  padding: 24px;
  font-family: system-ui, -apple-system, sans-serif;
  color: #1e293b;
  line-height: 1.55;
`;

const Card = styled.div`
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  padding: 20px;
  margin-bottom: 20px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.05);
`;

const Controls = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(210px, 1fr));
  gap: 16px;
`;

const Label = styled.label`
  display: flex;
  flex-direction: column;
  font-size: 14px;
  font-weight: 600;
  gap: 6px;
`;

const ChartGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(380px, 1fr));
  gap: 20px;
  margin-bottom: 20px;
`;

const StatRow = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
  gap: 12px;
  margin-top: 12px;
`;

const StatBox = styled.div<{ $accent: string }>`
  background: #f8fafc;
  border-left: 4px solid ${({ $accent }) => $accent};
  padding: 12px 14px;
  border-radius: 8px;
`;

function bayesPosterior1(prev: number, sens: number, spec: number): number {
  const tp = sens * prev;
  const fp = (1 - spec) * (1 - prev);
  return tp + fp === 0 ? 0 : tp / (tp + fp);
}

function correlatedJointPositive(p: number, rho: number): number {
  return Math.max(0, Math.min(1, p * p + rho * p * (1 - p)));
}

function bayesPosterior2(
  prev: number,
  sens: number,
  spec: number,
  rho: number,
): number {
  const bothPositiveGivenSick = correlatedJointPositive(sens, rho);
  const fpr = 1 - spec;
  const bothPositiveGivenHealthy = correlatedJointPositive(fpr, rho);
  const sickEvidence = bothPositiveGivenSick * prev;
  const healthyEvidence = bothPositiveGivenHealthy * (1 - prev);
  return sickEvidence + healthyEvidence === 0
    ? 0
    : sickEvidence / (sickEvidence + healthyEvidence);
}

export default function App() {
  const [prevalencePct, setPrevalencePct] = useState(0.1);
  const [sensitivityPct, setSensitivityPct] = useState(99);
  const [specificityPct, setSpecificityPct] = useState(99);
  const [correlation, setCorrelation] = useState(0);

  const prev = prevalencePct / 100;
  const sens = sensitivityPct / 100;
  const spec = specificityPct / 100;

  const post1Pct = useMemo(
    () => Number((bayesPosterior1(prev, sens, spec) * 100).toFixed(2)),
    [prev, sens, spec],
  );

  const post2Pct = useMemo(
    () => Number((bayesPosterior2(prev, sens, spec, correlation) * 100).toFixed(2)),
    [prev, sens, spec, correlation],
  );

  const prevalenceCurve = useMemo(() => {
    const points = [];
    for (let p = 0.05; p <= 5.001; p += 0.15) {
      const pFrac = p / 100;
      points.push({
        prevalence: Number(p.toFixed(2)),
        oneTest: Number((bayesPosterior1(pFrac, sens, spec) * 100).toFixed(2)),
        twoTests: Number(
          (bayesPosterior2(pFrac, sens, spec, correlation) * 100).toFixed(2),
        ),
      });
    }
    return points;
  }, [sens, spec, correlation]);

  const populationBreakdown = useMemo(() => {
    const pop = 10000;
    const sick = pop * prev;
    const healthy = pop - sick;
    return [
      {
        category: 'True Positives (Sick & +)',
        count: Number((sick * sens).toFixed(1)),
      },
      {
        category: 'False Positives (Healthy & +)',
        count: Number((healthy * (1 - spec)).toFixed(1)),
      },
    ];
  }, [prev, sens, spec]);

  return (
    <Page>
      <h1>Bayesian Updating &amp; the Base-Rate Fallacy Explorer</h1>
      <p>
        Even a <strong>99% accurate</strong> diagnostic test can produce mostly false
        positives when a condition is rare. Adjust prevalence, test accuracy, and
        repeat-test correlation to see how Bayes&apos; theorem updates belief.
      </p>

      <Card>
        <Controls>
          <Label>
            Base Rate / Prevalence: {prevalencePct.toFixed(2)}%
            <input
              type="range"
              min={0.05}
              max={5}
              step={0.05}
              value={prevalencePct}
              onChange={(event) => setPrevalencePct(Number(event.target.value))}
            />
          </Label>
          <Label>
            Sensitivity P(+ | Sick): {sensitivityPct.toFixed(1)}%
            <input
              type="range"
              min={80}
              max={99.9}
              step={0.1}
              value={sensitivityPct}
              onChange={(event) => setSensitivityPct(Number(event.target.value))}
            />
          </Label>
          <Label>
            Specificity P(- | Healthy): {specificityPct.toFixed(1)}%
            <input
              type="range"
              min={80}
              max={99.9}
              step={0.1}
              value={specificityPct}
              onChange={(event) => setSpecificityPct(Number(event.target.value))}
            />
          </Label>
          <Label>
            Test Correlation (ρ): {correlation.toFixed(2)}
            <input
              type="range"
              min={0}
              max={0.8}
              step={0.05}
              value={correlation}
              onChange={(event) => setCorrelation(Number(event.target.value))}
            />
          </Label>
        </Controls>

        <StatRow>
          <StatBox $accent="#64748b">
            <div style={{ fontSize: 12, color: '#475569' }}>Initial Prior P(Sick)</div>
            <div style={{ fontSize: 22, fontWeight: 700 }}>
              {prevalencePct.toFixed(2)}%
            </div>
          </StatBox>
          <StatBox $accent="#2563eb">
            <div style={{ fontSize: 12, color: '#475569' }}>After 1st Positive Test</div>
            <div style={{ fontSize: 22, fontWeight: 700 }}>{post1Pct}%</div>
          </StatBox>
          <StatBox $accent="#16a34a">
            <div style={{ fontSize: 12, color: '#475569' }}>After 2nd Positive Test</div>
            <div style={{ fontSize: 22, fontWeight: 700 }}>{post2Pct}%</div>
          </StatBox>
        </StatRow>
      </Card>

      <ChartGrid>
        <Card style={{ height: 360, marginBottom: 0 }}>
          <h3 style={{ marginTop: 0, fontSize: 16 }}>
            Posterior P(Sick | +) vs. Base Rate
          </h3>
          <ResponsiveContainer width="100%" height="88%">
            <ComposedChart
              data={prevalenceCurve}
              margin={{ top: 10, right: 16, bottom: 20, left: 0 }}
            >
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis
                dataKey="prevalence"
                label={{
                  value: 'Population Prevalence (%)',
                  position: 'bottom',
                  offset: 2,
                }}
              />
              <YAxis
                domain={[0, 100]}
                label={{
                  value: 'P(Sick | +) %',
                  angle: -90,
                  position: 'insideLeft',
                }}
              />
              <Tooltip />
              <Legend verticalAlign="top" height={36} />
              <ReferenceLine
                y={90}
                stroke="#dc2626"
                strokeDasharray="4 4"
                label={{
                  value: 'My Prior (90%)',
                  position: 'insideBottomRight',
                  fill: '#dc2626',
                }}
              />
              <Line
                type="monotone"
                dataKey="oneTest"
                name="1 Positive Test %"
                stroke="#2563eb"
                strokeWidth={2.5}
                dot={false}
              />
              <Line
                type="monotone"
                dataKey="twoTests"
                name="2 Positive Tests %"
                stroke="#16a34a"
                strokeWidth={2.5}
                dot={false}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </Card>

        <Card style={{ height: 360, marginBottom: 0 }}>
          <h3 style={{ marginTop: 0, fontSize: 16 }}>
            Positive Results Out of 10,000 People
          </h3>
          <ResponsiveContainer width="100%" height="88%">
            <BarChart
              data={populationBreakdown}
              margin={{ top: 10, right: 16, bottom: 20, left: 0 }}
            >
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="category" />
              <YAxis />
              <Tooltip />
              <Bar dataKey="count" name="People Testing Positive" fill="#3b82f6" />
            </BarChart>
          </ResponsiveContainer>
        </Card>
      </ChartGrid>

      <Card>
        <h2>Project Methodology &amp; Findings</h2>
        <p>
          <strong>1. The Question:</strong> At 99% sensitivity and 99% specificity,
          how strongly should one or two positive results update belief that a randomly
          screened person has a rare condition?
        </p>
        <p>
          <strong>2. Prior Guess:</strong> At 0.1% prevalence and 99% accuracy, a single
          positive result was initially judged to indicate about 90% probability of disease.
        </p>
        <p>
          <strong>3. Generative Model:</strong> True disease state D follows
          Bernoulli(π). Conditional test results have P(+ | D = 1) = sensitivity and
          P(+ | D = 0) = 1 - specificity. Bayes&apos; rule compares true-positive evidence
          with all positive evidence.
        </p>
        <p>
          <strong>4. Findings and Limitations:</strong> At 0.1% prevalence, 10 of 10,000
          sick people may test positive alongside about 100 healthy false positives,
          producing only <strong>{post1Pct}%</strong> probability after one test.
          Two correlated tests produce <strong>{post2Pct}%</strong>; correlation reduces
          the information gained from repeating the test.
        </p>
      </Card>
    </Page>
  );
}
