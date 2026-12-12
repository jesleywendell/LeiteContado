import { LogIn, LogOut, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { MIN_OTHERS_FOR_AVERAGE } from '../../api/contract';
import { eraseEverything, leaveCommunity } from '../../data/repository';
import { joinAndVerify } from '../../data/sync';
import { formatCommunityCode } from '../../domain/community-code';
import { Button } from '../components/button';
import { Card } from '../components/card';
import { ConfirmButton } from '../components/confirm-button';
import { Field } from '../components/field';
import { Notice } from '../components/notice';
import { Screen } from '../components/screen';
import { useAction } from '../hooks/use-action';
import type { SignedInData } from '../hooks/use-app-data';

export function CommunityScreen({ data }: { data: SignedInData }) {
  const { profile, syncState } = data;
  const [code, setCode] = useState('');
  const { errorMessage, run } = useAction();

  return (
    <Screen title="Comunidade e privacidade" backTo={{ page: 'inicio' }} isDemo={profile.isDemo}>
      {errorMessage && <Notice tone="error">{errorMessage}</Notice>}

      {profile.communityCode ? (
        <Card title="Sua comunidade">
          <p>
            <strong>{syncState?.averages.communityName ?? 'Comunidade'}</strong>
          </p>
          <p>
            Código: <strong>{formatCommunityCode(profile.communityCode)}</strong>
          </p>
          <ConfirmButton
            label="Sair da comunidade"
            question="Sair da comunidade? O que já foi enviado continua lá, sem o seu nome."
            confirmLabel="Sair"
            icon={LogOut}
            onConfirm={() => void run(leaveCommunity)}
          />
        </Card>
      ) : (
        <Card title="Entrar em uma comunidade" tone="pessego">
          <p>Peça o código a quem organiza a sua comunidade. Ele tem letras e números, como K7QM-4XT2.</p>
          <form
            className="flex flex-col gap-3"
            onSubmit={(event) => {
              event.preventDefault();
              void run(() => joinAndVerify(code));
            }}
          >
            <Field
              label="Código da comunidade"
              value={code}
              autoCapitalize="characters"
              autoComplete="off"
              spellCheck={false}
              onChange={(event) => setCode(event.target.value)}
            />
            <Button type="submit" icon={LogIn} disabled={!code.trim()}>
              Entrar
            </Button>
          </form>
        </Card>
      )}

      <Card title="O que sai do celular" tone="manteiga">
        <ul className="flex list-disc flex-col gap-2 pl-6">
          <li>Só o total de cada tipo de gasto, mês a mês. Por exemplo: ração, novembro, R$ 840,00.</li>
          <li>Nunca saem seu nome, o que você comprou, o dia da compra nem fotos.</li>
          <li>O celular se identifica por uma chave aleatória, que só existe nele.</li>
          <li>
            A média só aparece com pelo menos {MIN_OTHERS_FOR_AVERAGE} outros produtores, para ninguém ser reconhecido.
          </li>
          <li>Sem internet tudo funciona do mesmo jeito. A comparação usa a média da última sincronização.</li>
        </ul>
      </Card>

      <Card title="Neste celular">
        <p>Seus gastos ficam guardados aqui, no celular.</p>
        <ConfirmButton
          label="Apagar tudo deste celular"
          question="Apagar todos os gastos e o seu cadastro deste celular? Não dá para desfazer."
          confirmLabel="Apagar tudo"
          icon={Trash2}
          variant="danger"
          onConfirm={() => void run(eraseEverything)}
        />
      </Card>
    </Screen>
  );
}
