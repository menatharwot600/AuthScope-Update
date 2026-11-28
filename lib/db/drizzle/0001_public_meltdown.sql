CREATE INDEX "authscope_audit_events_actor_created_idx" ON "authscope_audit_events" USING btree ("actor_id","created_at");--> statement-breakpoint
CREATE INDEX "authscope_demo_resources_owner_id_idx" ON "authscope_demo_resources" USING btree ("owner_id");--> statement-breakpoint
CREATE INDEX "authscope_findings_user_status_idx" ON "authscope_findings" USING btree ("user_id","status");--> statement-breakpoint
CREATE INDEX "authscope_findings_run_id_idx" ON "authscope_findings" USING btree ("run_id");--> statement-breakpoint
CREATE INDEX "authscope_test_results_run_id_idx" ON "authscope_test_results" USING btree ("run_id");--> statement-breakpoint
CREATE INDEX "authscope_test_runs_user_created_idx" ON "authscope_test_runs" USING btree ("user_id","created_at");