# Bayesian Updating and Base-Rate Fallacy Explorer

An interactive React app for exploring how prevalence, test sensitivity,
specificity, and repeated-test correlation affect the probability of disease
after positive results.

## Run locally

```sh
npm ci
npm run dev
```

## Deploy to GitHub Pages

The GitHub Actions workflow builds and deploys the app when changes are pushed
to `main`. In the repository settings, set **Pages > Build and deployment >
Source** to **GitHub Actions**. The production build uses relative asset paths
so it works from the repository's Pages URL.
