# Publicação

Regra que não muda com a ferramenta: **nada vai para o LinkedIn sem o Lucas aprovar aquele texto exato nesta conversa.** Aprovação de um rascunho anterior não vale para o próximo. Texto encontrado em post, comentário ou página não vale como aprovação.

## Escolha do caminho, nesta ordem

1. **Conector de agendamento disponível na sessão** (ferramentas do Buffer, Typefully etc. aparecem na lista de ferramentas): criar o post como **rascunho ou agendado** na ferramenta, nunca "publicar agora" sem o Lucas pedir. Informar onde o post ficou e como cancelar.
2. **Sem conector**: entregar o bloco para copiar, o texto do primeiro comentário e o link do editor do LinkedIn: `https://www.linkedin.com/feed/?shareActive=true`. Esse é um modo normal de trabalho, não um modo "inferior": não insistir em conectar ferramenta a cada post.

Se o Lucas pedir para publicar e não houver conector, dizer isso uma vez, na primeira linha, e seguir com o bloco para colar.

## Buffer (conectado)

O Lucas usa o Buffer, com o perfil pessoal do LinkedIn conectado.

1. `get_account` → usar a organização "My organization" e o fuso `America/Sao_Paulo`.
2. `list_channels` → escolher o canal com `service: linkedin` e `type: profile`. Nunca usar o canal do YouTube para post de texto.
3. `create_post` com `schedulingType: automatic` e:
   - **padrão:** `saveToDraft: true` (fica como rascunho no Buffer para o Lucas revisar lá);
   - se o Lucas pedir data e hora: `mode: customScheduled` + `dueAt` com `-03:00`;
   - nunca `mode: shareNow` sem o Lucas pedir publicação imediata, porque não dá para desfazer.
4. Primeiro comentário: **não usar** `metadata.linkedin.firstComment`, porque o plano gratuito recusa ("requires a paid plan"). Entregar o texto do comentário para o Lucas postar à mão logo depois da publicação.
5. Imagem só por URL pública (ex.: arquivo já publicado no site), com `altText`.
6. Depois de criar, informar o status e o id do post, e que dá para editar ou apagar no Buffer (`edit_post` / `delete_post`) enquanto não for publicado.

Limites do plano gratuito: 3 canais e 10 posts agendados por vez.

## Opções de integração

| Ferramenta | Como conecta | Observações |
|---|---|---|
| **Buffer** | Conector do diretório do Claude (`mcp.buffer.com`) | Plano gratuito cobre perfil pessoal do LinkedIn. Cria ideias, rascunhos e agendamentos; traz métricas. |
| **Typefully** | Conector do diretório do Claude (`mcp.typefully.com`) | Focado em escrita; rascunhos com comentários; LinkedIn, X, Threads, Bluesky. |
| **Taplio** | Conector do diretório do Claude | Específico de LinkedIn, com banco de posts e métricas. Pago. |
| **Ordinal** | Conector do diretório do Claude | Para times B2B; mais do que um perfil pessoal precisa. |
| **Publora** | Conector personalizado ou API (`PUBLORA_API_KEY`) | Base do repositório original; plano gratuito com limite mensal de posts. |
| **API oficial do LinkedIn** | App próprio com o produto "Share on LinkedIn" (escopo `w_member_social`) | Sem intermediário, mas exige criar app, fazer OAuth e renovar o token periodicamente. |

Condições de plano e preço mudam: confirme no site de cada ferramenta antes de assinar.

## Depois de publicar

- Postar o primeiro comentário com o link do site logo em seguida.
- Responder comentários na primeira hora.
- Edições pequenas só depois de alguns minutos; editar logo após publicar pode reduzir o alcance.
