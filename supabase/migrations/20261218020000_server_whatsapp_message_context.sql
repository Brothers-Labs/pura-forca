-- Contexto da mensagem capturado no servidor junto do pedido. O frontend não escolhe
-- telefone, saudação, nomes, preços ou totais a partir de um carrinho desatualizado.
-- Depende de 20261218010000_optional_whatsapp_identification.sql.

ALTER TABLE public.whatsapp_orders ADD COLUMN message_context jsonb;
ALTER TABLE public.whatsapp_orders ADD CONSTRAINT whatsapp_orders_message_context_check CHECK (
  message_context IS NULL OR (
    jsonb_typeof(message_context) = 'object'
    AND (jsonb_typeof(message_context -> 'store_name') = 'string') IS TRUE
    AND char_length(btrim(message_context ->> 'store_name')) > 0
    AND (jsonb_typeof(message_context -> 'greeting') = 'string') IS TRUE
    AND char_length(btrim(message_context ->> 'greeting')) > 0
    AND (jsonb_typeof(message_context -> 'phone_number') = 'string') IS TRUE
    AND (message_context ->> 'phone_number') ~ '^[0-9]{10,15}$'
  )
);
COMMENT ON COLUMN public.whatsapp_orders.message_context IS
  'Snapshot de nome da loja, saudação e telefone do canal obtido do banco no registro do pedido. Preservado em reenvios idempotentes.';

-- Pedidos antigos recebem o contexto disponível no banco, sem alterar updated_at ou
-- reiniciar o prazo de expiração. Este bloco é atômico: uma falha também desfaz o DISABLE.
DO $backfill$
BEGIN
  ALTER TABLE public.whatsapp_orders DISABLE TRIGGER pura_forca_touch_updated_at;
  UPDATE public.whatsapp_orders o
     SET message_context = jsonb_build_object(
       'store_name', btrim(store.value #>> '{}'),
       'greeting', coalesce(nullif(btrim(settings.value ->> 'greeting'), ''),
         'Olá! Segue meu pedido na ' || btrim(store.value #>> '{}') || '.'),
       'phone_number', channel.phone_number
     )
    FROM public.whatsapp_channels channel
    CROSS JOIN public.store_settings store
    CROSS JOIN public.store_settings settings
   WHERE channel.id = o.channel_id
     AND store.key = 'store_name' AND store.is_public
     AND jsonb_typeof(store.value) = 'string'
     AND nullif(btrim(store.value #>> '{}'), '') IS NOT NULL
     AND settings.key = 'whatsapp_order' AND settings.is_public
     AND (settings.value -> 'greeting' IS NULL
       OR jsonb_typeof(settings.value -> 'greeting') IN ('string', 'null'));
  ALTER TABLE public.whatsapp_orders ENABLE TRIGGER pura_forca_touch_updated_at;
END;
$backfill$;

CREATE OR REPLACE FUNCTION private.capture_whatsapp_message_context() RETURNS trigger
  LANGUAGE plpgsql SECURITY DEFINER SET search_path TO '' AS $$
DECLARE
  v_store_name text;
  v_settings jsonb;
  v_phone_number text;
  v_greeting text;
BEGIN
  -- O bloqueio mantém o destino escolhido ativo e estável até o registro terminar.
  SELECT phone_number INTO v_phone_number FROM public.whatsapp_channels
   WHERE id = NEW.channel_id AND active FOR SHARE;
  IF v_phone_number IS NULL THEN
    PERFORM private.raise_domain_error('VALIDATION_FAILED', 'A compra pelo WhatsApp está indisponível.');
  END IF;

  SELECT nullif(btrim(value #>> '{}'), '') INTO v_store_name
    FROM public.store_settings
   WHERE key = 'store_name' AND is_public AND jsonb_typeof(value) = 'string';
  SELECT value INTO v_settings FROM public.store_settings
   WHERE key = 'whatsapp_order' AND is_public;
  IF v_store_name IS NULL OR v_settings IS NULL
     OR (v_settings -> 'greeting' IS NOT NULL
       AND jsonb_typeof(v_settings -> 'greeting') NOT IN ('string', 'null')) THEN
    PERFORM private.raise_domain_error('INVALID_RESPONSE', 'A configuração da loja está incompleta. Tente novamente mais tarde.');
  END IF;
  v_greeting := coalesce(nullif(btrim(v_settings ->> 'greeting'), ''),
    'Olá! Segue meu pedido na ' || v_store_name || '.');
  -- Sobrescreve qualquer valor fornecido por um chamador privilegiado: o banco é a fonte.
  NEW.message_context := jsonb_build_object(
    'store_name', v_store_name,
    'greeting', v_greeting,
    'phone_number', v_phone_number
  );
  RETURN NEW;
END;
$$;
ALTER FUNCTION private.capture_whatsapp_message_context() OWNER TO postgres;
REVOKE ALL ON FUNCTION private.capture_whatsapp_message_context() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER pura_forca_capture_whatsapp_message_context
  BEFORE INSERT ON public.whatsapp_orders
  FOR EACH ROW EXECUTE FUNCTION private.capture_whatsapp_message_context();

-- private.whatsapp_order_json já serializa to_jsonb(o): a nova coluna é retornada
-- automaticamente no RPC de criação, na atualização de status e no reenvio idempotente.
