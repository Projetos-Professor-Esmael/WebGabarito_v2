Acesse o projeto aqui: https://projetos-professor-esmael.github.io/WebGabarito_v2/

# WebGabarito 2.0

Gerador de cartões-resposta e corretor de provas por foto, que roda 100% no navegador (sem servidor, sem cadastro, sem custo).

## O jeito mais fácil: falar com o assistente
Toque em **Assistente** (canto da tela). Ele pergunta o que precisa e faz tudo: turma, lista de alunos (cole de uma planilha), disciplina, título, número de questões, alternativas e gabarito. Depois abre os cartões para imprimir e leva você à correção. Você não precisa conhecer nenhum menu.

## Fluxo do professor
1. **Montar** (pelo assistente ou nas telas Turmas e Provas) e cadastrar o gabarito.
2. **Imprimir** os cartões: um por aluno, com o QR identificando prova e aluno (A4, escala 100%, sem margens).
3. **Corrigir**: ao abrir *Correção*, o app pergunta como você vai enviar:
   - **Fotos contínuas**: fotografa um cartão, o app lê na hora, grava e já pede o próximo (ideal com o celular na mão).
   - **Envio único**: seleciona de uma vez várias fotos ou PDFs.
   Cartões lidos com segurança são gravados sozinhos; os duvidosos aparecem em amarelo para você conferir.
4. **Ver cartão**: ao lado de cada aluno (Correção, Início e Resultados) há o botão para ver a foto enviada, com cada resposta marcada e o gabarito.
5. **Resultados**: média, maior/menor nota, desvio padrão, aprovação, estatística por questão, questões críticas (<30%), relatório completo, auditoria individual e gráfico. Imprimir/PDF e exportar CSV.

## Backup (importante)
Os dados, incluindo as fotos dos cartões, ficam **só no navegador do aparelho em uso** e devem ser apagados ao final do processo. Por isso:
- Uma faixa no topo mostra se há dados sem backup e tem o botão **Salvar backup no aparelho** (no computador vai para Downloads; no celular abre o menu de compartilhar para salvar em Arquivos ou Drive).
- O navegador avisa se você tentar fechar a aba com dados sem backup.
- Em **Backup > Finalizar e limpar**, o app salva o backup e só então apaga tudo.
- Para voltar a um trabalho: **Restaurar um backup** (arquivo `.json`).

## Dicas para boa leitura
Fotografe a folha inteira, de cima, com os 4 quadrados pretos visíveis, texto na posição normal e boa luz. Preencha a bolha por completo com caneta preta ou azul escura. Se o QR ou os marcadores não forem encontrados, o app explica o motivo e você pode digitar as respostas.

## Publicar no GitHub Pages
Envie todos os arquivos para um repositório, ative Settings > Pages (branch `main`, pasta raiz) e abra o endereço gerado. Também funciona abrindo `index.html` no computador (a leitura de PDF exige o site publicado ou um servidor local).

## Estrutura
```
index.html   css/style.css   assets/hero.svg
js/app.js     base: banco local, cadastros, provas, cartão, relatórios
js/extra.js   camada v2: visual, modos de envio, ver cartão, backup
js/chat.js    assistente guiado (offline, sem IA externa)
js/omr.js     leitor óptico (QR, marcadores, perspectiva, bolhas)
lib/          qrcode, jsQR, pdf.js, chart.js
exemplos/     alunos.csv, respostas.csv
```
Calibração do leitor (`js/omr.js`): bolha marcada com preenchimento >= 50%, dúvida entre 20% e 50%. A geometria do cartão está em `cardSVG` (app.js) e `bolha` (omr.js): se mudar uma, mude a outra.

## Direitos e marca d'água
© 2026 Professor Esmael (@esmaelssz). Todos os direitos reservados (veja `LICENSE.txt`). Uma marca d'água "Desenvolvido por Professor Esmael · @esmaelssz" aparece em todas as telas e nos relatórios impressos, e uma linha de autoria sai no rodapé de cada cartão-resposta, em área que não interfere na leitura óptica. O backup também registra a origem. Observação: um app que roda no navegador pode ser copiado por quem tem acesso aos arquivos; a marca d'água e a licença dificultam o uso indevido e comprovam a autoria, mas não impedem a cópia tecnicamente.

## Limites desta versão
Sem exportação XLSX (use CSV, que abre no Excel). O assistente é guiado por regras: entende palavras-chave como "corrigir", "resultado", "backup", "prova", não conversa livremente.
