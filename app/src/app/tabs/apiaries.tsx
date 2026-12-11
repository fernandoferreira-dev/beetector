// Mostra as colmeias devolvidas pela API; a API ainda não disponibiliza dados de apiários ou telemetria.
// Endpoints em falta: GET /api/users/{userId}/apiaries, POST /api/users/{userId}/apiaries, PATCH /api/apiaries/{apiaryId}, GET /api/hives/{hiveId}/telemetry.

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
import MagnifyIcon from "@iconify-icons/mdi/magnify";
import BeeIcon from "@iconify-icons/roentgen/bee";

import { AppIcon } from "@/components/utilities/AppIcon";
import { getCurrentAccessToken, getCurrentUserId } from "@/services/auth-session";

type LatestReading = {
    receivedAt: string;
    temperature: number | null;
    humidityPct: number | null;
    beeBalance: number;
    stateCode: number | null;
    batteryPct: number | null;
};

type Hive = {
    hiveId: number;
    hiveName: string | null;
    hiveLat: number;
    hiveLon: number;
    batteryPercentage: number | null;
    favorite: boolean;
    latestReading: LatestReading | null;
};

function isHive(value: unknown): value is Hive {
    if (typeof value !== "object" || value === null) {
        return false;
    }

    return "hiveId" in value
        && typeof value.hiveId === "number"
        && Number.isInteger(value.hiveId)
        && "hiveName" in value
        && (typeof value.hiveName === "string" || value.hiveName === null)
        && "hiveLat" in value
        && typeof value.hiveLat === "number"
        && "hiveLon" in value
        && typeof value.hiveLon === "number"
        && "batteryPercentage" in value
        && (typeof value.batteryPercentage === "number" || value.batteryPercentage === null)
        && "favorite" in value
        && typeof value.favorite === "boolean";
}

function isLatestReading(value: unknown): value is LatestReading {
    if (typeof value !== "object" || value === null) {
        return false;
    }

    return "receivedAt" in value
        && typeof value.receivedAt === "string"
        && "beeBalance" in value
        && typeof value.beeBalance === "number"
        && "temperature" in value
        && (typeof value.temperature === "number" || value.temperature === null)
        && "humidityPct" in value
        && (typeof value.humidityPct === "number" || value.humidityPct === null)
        && "stateCode" in value
        && (typeof value.stateCode === "number" || value.stateCode === null)
        && "batteryPct" in value
        && (typeof value.batteryPct === "number" || value.batteryPct === null);
}

function isHiveList(value: unknown): value is Hive[] {
    return Array.isArray(value) && value.every(isHive);
}

function isReadingList(value: unknown): value is LatestReading[] {
    return Array.isArray(value) && value.every(isLatestReading);
}

function FilterChip({
    label,
    selected,
    onPress,
}: {
    label: string;
    selected: boolean;
    onPress: () => void;
}) {
    return (
        <Pressable
            onPress={onPress}
            className={`mr-2 shrink-0 rounded-full px-3 py-1.5 ${selected ? "bg-[#F59E0B]" : "bg-white"
                }`}
        >
            <Text
                className={`text-sm font-semibold ${selected ? "text-white" : "text-black"
                    }`}
            >
                {label}
            </Text>
        </Pressable>
    );
}

function HiveCard({ hive }: { hive: Hive }) {
    return (
        <View className="mb-3 flex-row items-center rounded-xl border border-[#EBD5A8] bg-white p-3">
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
                <Text className="mt-1 text-sm text-gray-500">
                    GPS: {hive.hiveLat.toFixed(4)}, {hive.hiveLon.toFixed(4)}
                </Text>
                <Text className="text-sm text-gray-500">
                    Bateria:{" "}
                    {hive.batteryPercentage === null
                        ? "N/D"
                        : `${hive.batteryPercentage}%`}
                </Text>
                {hive.latestReading ? (
                    <View className="mt-2 flex-row flex-wrap">
                        {hive.latestReading.temperature !== undefined ? (
                            <Text className="mr-4 text-sm text-gray-500">
                                Temp:{" "}
                                {hive.latestReading.temperature === null
                                    ? "N/D"
                                    : `${hive.latestReading.temperature.toFixed(1)}°C`}
                            </Text>
                        ) : null}
                        {hive.latestReading.humidityPct !== undefined ? (
                            <Text className="mr-4 text-sm text-gray-500">
                                Umid:{" "}
                                {hive.latestReading.humidityPct === null
                                    ? "N/D"
                                    : `${hive.latestReading.humidityPct.toFixed(1)}%`}
                            </Text>
                        ) : null}
                        {hive.latestReading.beeBalance !== undefined ? (
                            <Text className="mr-4 text-sm text-gray-500">
                                Balanço:{" "}
                                {hive.latestReading.beeBalance === null
                                    ? "N/D"
                                    : `${hive.latestReading.beeBalance.toFixed(1)}`}
                            </Text>
                        ) : null}
                        {hive.latestReading.stateCode !== undefined ? (
                            <Text className="mr-4 text-sm text-gray-500">
                                Estado:{" "}
                                {hive.latestReading.stateCode === null
                                    ? "N/D"
                                    : `${hive.latestReading.stateCode}`}
                            </Text>
                        ) : null}
                        {hive.latestReading.batteryPct !== undefined ? (
                            <Text className="mr-4 text-sm text-gray-500">
                                Bateria (Leitura):{" "}
                                {hive.latestReading.batteryPct === null
                                    ? "N/D"
                                    : `${hive.latestReading.batteryPct.toFixed(1)}%`}
                            </Text>
                        ) : null}
                    </View>
                ) : null}
            </View>
        </View>
    );
}

export default function ApiariesScreen() {
    const [search, setSearch] = useState("");
    const [favoritesOnly, setFavoritesOnly] = useState(false);
    const [hives, setHives] = useState<Hive[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [reloadCount, setReloadCount] = useState(0);
    const userId = getCurrentUserId();
    const accessToken = getCurrentAccessToken();

    useEffect(() => {
        let active = true;

        async function loadHives() {
            if (userId === null || accessToken === null) {
                setError("Inicia sessão para consultar as tuas colmeias.");
                setLoading(false);
                return;
            }

            const apiUrl = process.env.EXPO_PUBLIC_API_URL?.trim().replace(/\/+$/, "");
            if (!apiUrl) {
                setError("O URL da API não está configurado.");
                setLoading(false);
                return;
            }

            setLoading(true);
            setError(null);

            try {
                const response = await fetch(`${apiUrl}/api/users/${userId}/hives`, {
                    headers: {
                        Accept: "application/json",
                        Authorization: `Bearer ${accessToken}`,
                    },
                });
                if (!response.ok) {
                    throw new Error(`Não foi possível carregar as colmeias. Código de estado HTTP: ${response.status}`);
                }

                const responseBody: unknown = await response.json();
                if (!isHiveList(responseBody)) {
                    throw new Error(`A API devolveu uma lista de colmeias inválida.`);
                }

                const hivesWithReadings = await Promise.all(
                    responseBody.map(async (hive) => {
                        try {
                            const readingResponse = await fetch(
                                `${apiUrl}/api/users/${userId}/hives/${hive.hiveId}/readings`,
                                {
                                    headers: {
                                        Accept: "application/json",
                                        Authorization: `Bearer ${accessToken}`,
                                    },
                                },
                            );

                            if (!readingResponse.ok || readingResponse.status === 204) {
                                return { ...hive, latestReading: null };
                            }

                            const readingBody: unknown = await readingResponse.json();
                            if (!isReadingList(readingBody) || readingBody.length === 0) {
                                return { ...hive, latestReading: null };
                            }

                            return {
                                ...hive,
                                latestReading: readingBody[readingBody.length - 1],
                            };
                        } catch {
                            return { ...hive, latestReading: null };
                        }
                    }),
                );

                if (active) {
                    setHives(hivesWithReadings);
                }
            } catch (loadError) {
                if (active) {
                    setHives([]);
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

    const visibleHives = useMemo(() => {
        const query = search.trim().toLowerCase();
        return hives.filter((hive) =>
            (!query
                || (hive.hiveName?.trim() || `Colmeia #${hive.hiveId}`)
                    .toLowerCase()
                    .includes(query))
            && (!favoritesOnly || hive.favorite),
        );
    }, [favoritesOnly, hives, search]);

    return (
        <View className="flex-1 bg-[#F0F0F0]">
            <View className="flex-row items-center px-4 pb-3 pt-4">
                <View className="h-12 flex-1 flex-row items-center rounded-xl border border-gray-400 bg-[#FBF9F2] px-3">
                    <AppIcon icon={MagnifyIcon} size={24} color="#6B7280" />
                    <TextInput
                        value={search}
                        onChangeText={setSearch}
                        placeholder="Pesquisar colmeia..."
                        placeholderTextColor="#9CA3AF"
                        className="ml-2 flex-1 text-base text-black"
                    />
                </View>
            </View>

            <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                className="mb-3 max-h-10 grow-0"
                contentContainerClassName="items-center px-4"
            >
                <FilterChip
                    label="Todas"
                    selected={!favoritesOnly}
                    onPress={() => setFavoritesOnly(false)}
                />
                <FilterChip
                    label="Favoritas"
                    selected={favoritesOnly}
                    onPress={() => setFavoritesOnly(true)}
                />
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
                    data={visibleHives}
                    keyExtractor={(item) => String(item.hiveId)}
                    contentContainerClassName="px-4 pb-8"
                    renderItem={({ item }) => <HiveCard hive={item} />}
                    ListEmptyComponent={
                        error ? undefined : (
                            <Text className="mt-8 text-center text-sm text-gray-500">
                                {hives.length === 0
                                    ? "Ainda não existem colmeias para mostrar."
                                    : "Nenhuma colmeia corresponde à pesquisa."}
                            </Text>
                        )
                    }
                />
            )}
        </View>
    );
}
