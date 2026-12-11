# Checkout demonstration

Start the three local services with npm run dev. Register in the console, open Demo playground, leave the scenario on guided and select Start guided demo. RMS creates a dedicated workspace, project, synthetic environment, new-checkout flag and temporary environment key. Open live metrics to inspect the generated traffic.

The worker first measures a healthy 10% cohort. The simulator promotes to 25% and introduces checkout failures in the newly admitted cohort. Two consecutive unhealthy windows trigger a rollback. The feature receives a new version containing the prior 10% configuration. The incident records the change and fresh successful traffic verifies recovery. Open View incident for the timeline and export controls.

Select healthy, faulty or latency mode to vary the scenario. Adjust requests per burst, added latency and failure percentage. Apply settings during a run, stop traffic, or reset the workspace created by that run. The simulator marks its telemetry synthetic.

For a terminal demonstration run npm run demo in a second terminal. A successful run prints its incident ID, restored version and verified status. To place individual test orders, set RMS_API_KEY to an environment key for a local new-checkout flag and run npm start -w @rms/demo. Open http://127.0.0.1:4100.
