// Mostra as colmeias e as últimas leituras devolvidas pela API.
// os filtros (Todos / Alarme / Calma / Ativa) e o botão "Novo Apiário" são placeholder do figma: so mudam estado local / ainda nao fazem nada.
import { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import HiveIcon from "@iconify-icons/mdi/beehive-outline";
import MagnifyIcon from "@iconify-icons/mdi/magnify";
import PencilIcon from "@iconify-icons/mdi/pencil";
import PlusIcon from "@iconify-icons/mdi/plus";
import BeeIcon from "@iconify-icons/roentgen/bee";
import HiveDetailsPopup from "@/components/app-hiveDetailsPopup";
import { AppIcon } from "@/components/utilities/AppIcon";
import {
  getCurrentAccessToken,
  getCurrentUserId,
} from "@/services/auth-session";

type Hive = {
  hiveId: number;
  hiveName: string | null;
  hiveLat: number | null;
  hiveLon: number | null;
  batteryPercentage: number | null;
  favorite: boolean;
};

type HiveReading = {
  temperature: number | null;
  humidityPct: number | null;
  beeBalance: number;
  stateCode: number | null;
  batteryPct: number | null;
};

type HiveWithReading = Hive & {
  latestReading: HiveReading | null;
  readingError: string | null;
};

type Apiary = {
  apiaryId: number;
  apiaryName: string;
  apiaryLat: number | null;
  apiaryLon: number | null;
  hives: Hive[];
};

type ApiaryWithReadings = Omit<Apiary, "hives"> & {
  hives: HiveWithReading[];
};

function isHive(value: unknown): value is Hive {
  if (typeof value !== "object" || value === null) {
    return false;
  }

  return (
    "hiveId" in value &&
    typeof value.hiveId === "number" &&
    Number.isInteger(value.hiveId) &&
    "hiveName" in value &&
    (typeof value.hiveName === "string" || value.hiveName === null) &&
    "hiveLat" in value &&
    (typeof value.hiveLat === "number" || value.hiveLat === null) &&
    "hiveLon" in value &&
    (typeof value.hiveLon === "number" || value.hiveLon === null) &&
    "batteryPercentage" in value &&
    (typeof value.batteryPercentage === "number" ||
      value.batteryPercentage === null) &&
    "favorite" in value &&
    typeof value.favorite === "boolean"
  );
}

function isHiveList(value: unknown): value is Hive[] {
  return Array.isArray(value) && value.every(isHive);
}

function isApiary(value: unknown): value is Apiary {
  if (typeof value !== "object" || value === null) {
    return false;
  }

  return (
    "apiaryId" in value &&
    typeof value.apiaryId === "number" &&
    Number.isInteger(value.apiaryId) &&
    "apiaryName" in value &&
    typeof value.apiaryName === "string" &&
    "apiaryLat" in value &&
    (typeof value.apiaryLat === "number" || value.apiaryLat === null) &&
    "apiaryLon" in value &&
    (typeof value.apiaryLon === "number" || value.apiaryLon === null) &&
    "hives" in value &&
    isHiveList(value.hives)
  );
}

function isApiaryList(value: unknown): value is Apiary[] {
  return Array.isArray(value) && value.every(isApiary);
}

function isHiveReading(value: unknown): value is HiveReading {
  if (typeof value !== "object" || value === null) {
    return false;
  }

  return (
    "temperature" in value &&
    (typeof value.temperature === "number" || value.temperature === null) &&
    "humidityPct" in value &&
    (typeof value.humidityPct === "number" || value.humidityPct === null) &&
    "beeBalance" in value &&
    typeof value.beeBalance === "number" &&
    "stateCode" in value &&
    (typeof value.stateCode === "number" || value.stateCode === null) &&
    "batteryPct" in value &&
    (typeof value.batteryPct === "number" || value.batteryPct === null)
  );
}

async function loadLatestReading(
  apiUrl: string,
  userId: number,
  hiveId: number,
  accessToken: string,
): Promise<HiveReading | null> {
  const response = await fetch(
    `${apiUrl}/api/users/${userId}/hives/${hiveId}/readings/latest`,
    {
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${accessToken}`,
      },
    },
  );

  if (response.status === 204) {
    return null;
  }
  if (!response.ok) {
    throw new Error(`Código de estado HTTP: ${response.status}`);
  }

  const responseBody: unknown = await response.json();
  if (!isHiveReading(responseBody)) {
    throw new Error("A API devolveu uma leitura inválida.");
  }

  return responseBody;
}

const STATE_LABELS: Record<number, string> = {
  0: "Sem sinal",
  1: "Calmo",
  2: "Ativo",
  3: "Sem Rainha",
  4: "Alarme",
};

function getStateLabel(code: number | null | undefined): string {
  if (code === null || code === undefined) {
    return "N/D";
  }
  return STATE_LABELS[code] ?? `Desconhecido (${code})`;
}

const FILTERS: { label: string; dotClass?: string; stateCodes?: number[] }[] = [
  { label: "Todos" },
  { label: "Alarme/Sem Rainha", dotClass: "bg-[#E5446D]", stateCodes: [3, 4] },
  { label: "Calma", dotClass: "bg-[#5CD6B0]", stateCodes: [1] },
  { label: "Ativa", dotClass: "bg-[#3F3FD9]", stateCodes: [2] },
  { label: "Sem sinal", dotClass: "bg-gray-400", stateCodes: [0] },
];

function FilterChip({
  label,
  dotClass,
  selected,
  onPress,
}: {
  label: string;
  dotClass?: string;
  selected: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      className={`mr-2 shrink-0 flex-row items-center rounded-full px-3 py-1.5 ${
        selected ? "bg-[#F59E0B]" : "bg-white"
      }`}
    >
      {dotClass ? (
        <View className={`mr-1.5 h-2.5 w-2.5 rounded-full ${dotClass}`} />
      ) : null}
      <Text
        className={`text-sm font-semibold ${
          selected ? "text-white" : "text-black"
        }`}
      >
        {label}
      </Text>
    </Pressable>
  );
}

function HiveCard({
  hive,
  onRetry,
  onToggleFavorite,
  favoriteUpdating,
  favoriteError,
}: {
  hive: HiveWithReading;
  onRetry: () => void;
  onToggleFavorite: (hiveId: number, favorite: boolean) => void;
  favoriteUpdating: boolean;
  favoriteError: string | null;
}) {
  const reading = hive.latestReading;
  const batteryPercentage = reading?.batteryPct ?? hive.batteryPercentage;
  const [isPopupVisible, setIsPopupVisible] = useState(false);

  return (
    <View className="mb-2 flex-row items-center rounded-lg border border-[#EBD5A8] bg-[#F4E9D6] px-2 py-2">
      <View className="mr-3 h-12 w-12 items-center justify-center rounded-full bg-[#FFF4D6]">
        <AppIcon icon={BeeIcon} size={32} color="#F5B400" />
      </View>

      <View className="flex-1">
        <View className="flex-row items-center">
          <Text className="flex-1 text-base font-bold text-black">
            {hive.hiveName?.trim() || `Colmeia #${hive.hiveId}`}
          </Text>
          {hive.favorite ? (
            <Text className="ml-2 text-xs font-semibold text-[#9A6700]">
              Favorita
            </Text>
          ) : null}
        </View>
        {favoriteError ? (
          <Text className="text-xs text-[#B42318]">
            Não foi possível atualizar favorito: {favoriteError}
          </Text>
        ) : null}
        {hive.readingError ? (
          <View>
            <Text className="text-sm text-[#B42318]">
              Não foi possível carregar as leituras: {hive.readingError}
            </Text>
            <Pressable
              onPress={onRetry}
              className="mt-2 self-start rounded-lg bg-[#F59E0B] px-3 py-1.5"
            >
              <Text className="text-sm font-semibold text-white">
                Tentar novamente
              </Text>
            </Pressable>
          </View>
        ) : reading ? (
          <>
            <Text className="text-sm font-semibold text-gray-500">
              Estado: {getStateLabel(reading.stateCode)}
            </Text>
            <Text className="text-[11px] text-gray-500">
              Variação estimada hoje:{" "}
              {/* se o valor for positivo aparece um + a frente do numero do beeBalance e vice versa */}
              {reading.beeBalance > 0
                ? `+${reading.beeBalance}`
                : reading.beeBalance}{" "}
              abelhas
            </Text>
          </>
        ) : (
          <Text className="text-sm text-gray-500">
            Ainda não existem leituras para esta colmeia.
          </Text>
        )}
      </View>

      <Pressable
        onPress={() => setIsPopupVisible(true)}
        hitSlop={8}
        accessibilityRole="button"
        accessibilityLabel={`Ver detalhes da colmeia ${hive.hiveName?.trim() || hive.hiveId}`}
        className="ml-2"
      >
        <Text className="text-xl text-gray-500">&gt;</Text>
      </Pressable>
      <Pressable
        onPress={() => onToggleFavorite(hive.hiveId, !hive.favorite)}
        disabled={favoriteUpdating}
        hitSlop={8}
        accessibilityRole="button"
        accessibilityLabel={
          hive.favorite
            ? "Remover colmeia dos favoritos"
            : "Adicionar colmeia aos favoritos"
        }
        accessibilityState={{
          selected: hive.favorite,
          disabled: favoriteUpdating,
        }}
        className="ml-2"
      >
        {favoriteUpdating ? (
          <ActivityIndicator size="small" color="#F5B400" />
        ) : (
          <>
            {/* //beeicon como placeholder */}
            <AppIcon
              icon={BeeIcon}
              size={18}
              color={hive.favorite ? "#F5B400" : "#9CA3AF"}
            />
          </>
        )}
      </Pressable>
      <HiveDetailsPopup
        visible={isPopupVisible}
        onClose={() => setIsPopupVisible(false)}
        name={hive.hiveName?.trim() || `Colmeia #${hive.hiveId}`}
        battery={batteryPercentage === null ? "N/D" : `${batteryPercentage}%`}
        temperature={
          reading?.temperature === null || reading?.temperature === undefined
            ? "N/D"
            : `${reading.temperature} °C`
        }
        humidity={
          reading?.humidityPct === null || reading?.humidityPct === undefined
            ? "N/D"
            : `${reading.humidityPct}%`
        }
        balance={
          reading?.beeBalance === undefined
            ? "N/D"
            : `${reading.beeBalance > 0 ? "+" : ""}${reading.beeBalance} abelhas`
        }
      />
    </View>
  );
}

function ApiaryCard({
  apiary,
  onRetry,
  onToggleFavorite,
  updatingHiveIds,
  favoriteErrors,
}: {
  apiary: ApiaryWithReadings;
  onRetry: () => void;
  onToggleFavorite: (hiveId: number, favorite: boolean) => void;
  updatingHiveIds: Set<number>;
  favoriteErrors: Record<number, string>;
}) {
  const [expanded, setExpanded] = useState(true);

  return (
    <View
      className={`mb-4 overflow-hidden rounded-xl bg-white ${
        expanded ? "border border-gray-400" : ""
      }`}
    >
      <View className="flex-row items-center p-3">
        <View className="mr-3 h-14 w-14 items-center justify-center rounded-xl border border-[#F5C26B] bg-[#FFF4D6]">
          <AppIcon icon={HiveIcon} size={34} color="#F59E0B" />
        </View>

        <View className="flex-1">
          <Text className="text-base font-bold text-black">
            {apiary.apiaryName.trim()
              ? `Apiário - ${apiary.apiaryName.trim()}`
              : `Apiário #${apiary.apiaryId}`}
          </Text>
          {apiary.apiaryLat !== null && apiary.apiaryLon !== null ? (
            <Text className="mt-0.5 text-xs text-gray-500">
              GPS: {apiary.apiaryLat.toFixed(4)}, {apiary.apiaryLon.toFixed(4)}
            </Text>
          ) : null}
          <View className="mt-1 self-start rounded-full bg-gray-200 px-2 py-0.5">
            <Text className="text-xs font-semibold text-gray-600">
              {apiary.hives.length}{" "}
              {apiary.hives.length === 1 ? "colmeia" : "colmeias"}
            </Text>
          </View>
        </View>

        <Pressable
          onPress={() => {}}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel={`Editar ${apiary.apiaryName.trim() || `apiário #${apiary.apiaryId}`}`}
          className="mr-3"
        >
          <AppIcon icon={PencilIcon} size={22} color="#6B7280" />
        </Pressable>
        <Pressable
          onPress={() => setExpanded((value) => !value)}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel={
            expanded ? "Recolher apiário" : "Expandir apiário"
          }
        >
          <Text
            className={`text-xl text-gray-500 ${
              expanded ? "rotate-90" : "-rotate-90"
            }`}
          >
            &lt;
          </Text>
        </Pressable>
      </View>

      {expanded ? (
        <View className="bg-[#F3F3F3] px-2 pb-1 pt-2">
          {apiary.hives.length > 0 ? (
            apiary.hives.map((hive) => (
              <HiveCard
                key={hive.hiveId}
                hive={hive}
                onRetry={onRetry}
                onToggleFavorite={onToggleFavorite}
                favoriteUpdating={updatingHiveIds.has(hive.hiveId)}
                favoriteError={favoriteErrors[hive.hiveId] ?? null}
              />
            ))
          ) : (
            <Text className="mb-2 rounded-lg border border-[#EBD5A8] bg-[#F4E9D6] p-3 text-sm text-gray-500">
              Este apiário ainda não tem colmeias.
            </Text>
          )}
        </View>
      ) : null}
    </View>
  );
}

export default function ApiariesScreen() {
  const [search, setSearch] = useState("");
  const [selectedFilter, setSelectedFilter] = useState("Todos");
  const [apiaries, setApiaries] = useState<ApiaryWithReadings[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadCount, setReloadCount] = useState(0);
  const [updatingHiveIds, setUpdatingHiveIds] = useState<Set<number>>(
    () => new Set(),
  );
  const [favoriteErrors, setFavoriteErrors] = useState<Record<number, string>>(
    {},
  );
  const userId = getCurrentUserId();
  const accessToken = getCurrentAccessToken();

  async function updateHiveFavorite(hiveId: number, favorite: boolean) {
    if (userId === null || accessToken === null) {
      setFavoriteErrors((current) => ({
        ...current,
        [hiveId]: "Inicia sessão para alterar os favoritos.",
      }));
      return;
    }

    const apiUrl = process.env.EXPO_PUBLIC_API_URL?.trim().replace(/\/+$/, "");
    if (!apiUrl) {
      setFavoriteErrors((current) => ({
        ...current,
        [hiveId]: "O URL da API não está configurado.",
      }));
      return;
    }

    setUpdatingHiveIds((current) => new Set(current).add(hiveId));
    setFavoriteErrors((current) => {
      const next = { ...current };
      delete next[hiveId];
      return next;
    });

    try {
      const response = await fetch(
        `${apiUrl}/api/users/${userId}/hives/${hiveId}/favorite`,
        {
          method: "PATCH",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
            Authorization: `Bearer ${accessToken}`,
          },
          body: JSON.stringify({ favorite }),
        },
      );
      if (!response.ok) {
        throw new Error(`Código de estado HTTP: ${response.status}`);
      }

      setApiaries((current) =>
        current.map((apiary) => ({
          ...apiary,
          hives: apiary.hives.map((hive) =>
            hive.hiveId === hiveId ? { ...hive, favorite } : hive,
          ),
        })),
      );
    } catch (updateError) {
      setFavoriteErrors((current) => ({
        ...current,
        [hiveId]:
          updateError instanceof Error
            ? updateError.message
            : "Erro desconhecido.",
      }));
    } finally {
      setUpdatingHiveIds((current) => {
        const next = new Set(current);
        next.delete(hiveId);
        return next;
      });
    }
  }

  useEffect(() => {
    let active = true;

    async function loadHives() {
      if (userId === null || accessToken === null) {
        setError("Inicia sessão para consultar as tuas colmeias.");
        setLoading(false);
        return;
      }

      const apiUrl = process.env.EXPO_PUBLIC_API_URL?.trim().replace(
        /\/+$/,
        "",
      );
      if (!apiUrl) {
        setError("O URL da API não está configurado.");
        setLoading(false);
        return;
      }

      setLoading(true);
      setError(null);

      try {
        const response = await fetch(`${apiUrl}/api/users/${userId}/apiaries`, {
          headers: {
            Accept: "application/json",
            Authorization: `Bearer ${accessToken}`,
          },
        });
        if (!response.ok) {
          throw new Error(
            `Não foi possível carregar os apiários. Código de estado HTTP: ${response.status}`,
          );
        }

        const responseBody: unknown = await response.json();
        if (!isApiaryList(responseBody)) {
          throw new Error(`A API devolveu uma lista de apiários inválida.`);
        }

        const apiariesWithReadings = await Promise.all(
          responseBody.map(async (apiary): Promise<ApiaryWithReadings> => {
            const hivesWithReadings = await Promise.all(
              apiary.hives.map(async (hive): Promise<HiveWithReading> => {
                try {
                  const latestReading = await loadLatestReading(
                    apiUrl,
                    userId,
                    hive.hiveId,
                    accessToken,
                  );
                  return { ...hive, latestReading, readingError: null };
                } catch (readingError) {
                  return {
                    ...hive,
                    latestReading: null,
                    readingError:
                      readingError instanceof Error
                        ? readingError.message
                        : "Erro desconhecido.",
                  };
                }
              }),
            );

            return { ...apiary, hives: hivesWithReadings };
          }),
        );

        if (active) {
          setApiaries(apiariesWithReadings);
        }
      } catch (loadError) {
        if (active) {
          setApiaries([]);
          setError(
            loadError instanceof Error
              ? loadError.message
              : "Não foi possível carregar as colmeias.",
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void loadHives();

    return () => {
      active = false;
    };
  }, [accessToken, reloadCount, userId]);

  const visibleApiaries = useMemo(() => {
    const query = search.trim().toLowerCase();
    const activeStateCodes =
      FILTERS.find((filter) => filter.label === selectedFilter)?.stateCodes ??
      null;

    return apiaries
      .map((apiary) => {
        const visibleHives = apiary.hives.filter((hive) => {
          const matchesSearch =
            !query ||
            apiary.apiaryName.toLowerCase().includes(query) ||
            (hive.hiveName?.trim() || `Colmeia #${hive.hiveId}`)
              .toLowerCase()
              .includes(query);

          const matchesState =
            activeStateCodes === null ||
            (hive.latestReading?.stateCode != null &&
              activeStateCodes.includes(hive.latestReading.stateCode));

          return matchesSearch && matchesState;
        });

        return { ...apiary, hives: visibleHives };
      })
      .filter((apiary) =>
        activeStateCodes !== null
          ? apiary.hives.length > 0
          : !query ||
            apiary.apiaryName.toLowerCase().includes(query) ||
            apiary.hives.length > 0,
      );
  }, [apiaries, search, selectedFilter]);

  return (
    <View className="flex-1 bg-[#F0F0F0]">
      <View className="flex-row items-center px-4 pb-3 pt-4">
        <View className="mr-3 h-12 flex-1 flex-row items-center rounded-xl border border-gray-400 bg-[#FBF9F2] px-3">
          <AppIcon icon={MagnifyIcon} size={24} color="#6B7280" />
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Pesquisar apiário..."
            placeholderTextColor="#9CA3AF"
            className="ml-2 flex-1 text-base text-black"
          />
        </View>

        <Pressable
          onPress={() => {
            // todo: popup de novo apiario
          }}
          className="h-12 flex-row items-center rounded-xl bg-[#F59E0B] px-4"
        >
          <AppIcon icon={PlusIcon} size={22} color="#FFFFFF" />
          <Text className="ml-1.5 text-base font-bold text-white">
            Novo Apiário
          </Text>
        </Pressable>
      </View>

      {/* filtros */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        className="mb-3 max-h-10 grow-0"
        contentContainerClassName="items-center px-4"
      >
        {FILTERS.map((filter) => (
          <FilterChip
            key={filter.label}
            label={filter.label}
            dotClass={filter.dotClass}
            selected={selectedFilter === filter.label}
            onPress={() => setSelectedFilter(filter.label)}
          />
        ))}
      </ScrollView>

      {error ? (
        <View className="mx-4 mb-3 rounded-xl bg-white p-4">
          <Text className="text-sm text-[#B42318]">{error}</Text>
          {userId !== null ? (
            <Pressable
              onPress={() => setReloadCount((count) => count + 1)}
              className="mt-3 self-start rounded-lg bg-[#F59E0B] px-4 py-2"
            >
              <Text className="font-semibold text-white">Tentar novamente</Text>
            </Pressable>
          ) : null}
        </View>
      ) : null}

      {loading ? (
        <ActivityIndicator className="mt-8" color="#F59E0B" />
      ) : (
        <FlatList
          data={visibleApiaries}
          keyExtractor={(item) => String(item.apiaryId)}
          contentContainerClassName="px-4 pb-8"
          renderItem={({ item }) => (
            <ApiaryCard
              apiary={item}
              onRetry={() => setReloadCount((count) => count + 1)}
              onToggleFavorite={(hiveId, favorite) => {
                void updateHiveFavorite(hiveId, favorite);
              }}
              updatingHiveIds={updatingHiveIds}
              favoriteErrors={favoriteErrors}
            />
          )}
          ListEmptyComponent={
            error ? undefined : (
              <Text className="mt-8 text-center text-sm text-gray-500">
                {apiaries.length === 0
                  ? "Ainda não existem apiários para mostrar."
                  : "Nenhum apiário ou colmeia corresponde aos filtros."}
              </Text>
            )
          }
        />
      )}
    </View>
  );
}
