CREATE TABLE "configuracoes_usuario" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"idioma" text DEFAULT 'pt-BR' NOT NULL,
	"moeda" text DEFAULT 'BRL' NOT NULL,
	"regiao" text DEFAULT 'BR' NOT NULL,
	"formato_data" text DEFAULT 'DD/MM/AAAA' NOT NULL,
	"tema" text DEFAULT 'claro' NOT NULL
);
--> statement-breakpoint
CREATE TABLE "notificacoes_usuario" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"roteiros" boolean DEFAULT true NOT NULL,
	"viagens" boolean DEFAULT true NOT NULL,
	"novidades" boolean DEFAULT false NOT NULL
);
--> statement-breakpoint
CREATE TABLE "preferencias_usuario" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"transportes" jsonb DEFAULT '["Carro"]'::jsonb NOT NULL,
	"interesses" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"orcamento" text DEFAULT 'Economico' NOT NULL
);
--> statement-breakpoint
CREATE TABLE "usuarios" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"neon_auth_user_id" text NOT NULL,
	"nome" text NOT NULL,
	"email" text NOT NULL,
	"telefone" text,
	"cidade" text,
	"avatar_url" text,
	"criado_em" timestamp with time zone DEFAULT now() NOT NULL,
	"atualizado_em" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "viagens" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"titulo" text NOT NULL,
	"origem" text NOT NULL,
	"destino" text NOT NULL,
	"data_ida" date NOT NULL,
	"data_volta" date NOT NULL,
	"viajantes" integer NOT NULL,
	"transporte" text NOT NULL,
	"orcamento" numeric(12, 2),
	"preferencias" jsonb,
	"observacoes" text,
	"roteiro" text NOT NULL,
	"locais" jsonb,
	"status" text DEFAULT 'planejada' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "viagens_viajantes_check" CHECK ("viagens"."viajantes" BETWEEN 1 AND 8),
	CONSTRAINT "viagens_status_check" CHECK ("viagens"."status" IN ('planejada', 'em_andamento', 'concluida')),
	CONSTRAINT "viagens_datas_check" CHECK ("viagens"."data_volta" >= "viagens"."data_ida")
);
--> statement-breakpoint
ALTER TABLE "configuracoes_usuario" ADD CONSTRAINT "configuracoes_usuario_user_id_usuarios_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."usuarios"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "notificacoes_usuario" ADD CONSTRAINT "notificacoes_usuario_user_id_usuarios_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."usuarios"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "preferencias_usuario" ADD CONSTRAINT "preferencias_usuario_user_id_usuarios_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."usuarios"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "viagens" ADD CONSTRAINT "viagens_user_id_usuarios_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."usuarios"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "configuracoes_usuario_user_id_unique" ON "configuracoes_usuario" USING btree ("user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "notificacoes_usuario_user_id_unique" ON "notificacoes_usuario" USING btree ("user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "preferencias_usuario_user_id_unique" ON "preferencias_usuario" USING btree ("user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "usuarios_neon_auth_user_id_unique" ON "usuarios" USING btree ("neon_auth_user_id");--> statement-breakpoint
CREATE INDEX "usuarios_email_idx" ON "usuarios" USING btree ("email");--> statement-breakpoint
CREATE INDEX "viagens_user_id_idx" ON "viagens" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "viagens_status_idx" ON "viagens" USING btree ("status");--> statement-breakpoint
CREATE INDEX "viagens_created_at_idx" ON "viagens" USING btree ("created_at");