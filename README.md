# BusLog

Diário privado de linhas e viagens de ônibus, com mapa centrado em São Paulo.

Com Node 24, execute `npm ci` e `npm run dev`. Acesse http://localhost:3030. Para produção local use `npm run build` e `npm start`. Depois do build, `npm test` usa Chrome com perfis descartáveis.

## Dados

O perfil local salva tudo no localStorage desta origem. Quem usar o mesmo navegador poderá ler esse diário. Em Perfil, entre com usuário e senha do Trilho SP para salvar na conta. O login é separado entre sites. É possível copiar o diário local para uma conta vazia. A cópia mantém o original local. Baixe um JSON no Perfil para guardar uma cópia.

A configuração usa o projeto Metro, com possibilidade de substituir NEXT_PUBLIC_SUPABASE_URL e NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY. A migração buslog_diaries já foi aplicada no projeto Metro. Cada conta utiliza uma linha privada em JSONB. O controle de revisão evita sobrescrever mudanças feitas em outro aparelho. Recarregue para buscar atualizações. A versão inicial lê e grava o diário completo.

## Mapa

Os mapas de fundo do OpenStreetMap dependem de internet. Ao marcar o percurso, toque no embarque, nos pontos intermediários e por último no desembarque. A distância aproxima o percurso por segmentos retos. O calor considera só viagens com percurso. Pontos são identificados pela posição arredondada a quatro casas decimais ou pelo nome informado quando não há coordenadas. Linhas são agrupadas pelo serviço e identificação digitada. Inclua a cidade ou empresa no nome quando necessário para distinguir linhas homônimas.

O arquivo BusLog.html é o protótipo independente, com exemplos fictícios. A aplicação em app/ começa vazia.
