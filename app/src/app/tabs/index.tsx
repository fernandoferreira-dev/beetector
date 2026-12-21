// As notificações continuam mockup; fechar só as remove do estado local.

import { useEffect, useState } from "react";
import HiveIcon from "@iconify-icons/mdi/beehive-outline";
import BeeIcon from "@iconify-icons/roentgen/bee";
import { AppIcon } from "@/components/utilities/AppIcon";

import {
    ActivityIndicator,
    Pressable,
    ScrollView,
    Text,
    View,
} from "react-native";

import {
    getCurrentAccessToken,
    getCurrentUserId,
} from "@/services/auth-session";

type NotificationType = "warning" | "info" | "error";

type FavoriteHive = {
    hiveId: number;
    hiveName: string | null;
    hiveLat: number;
    hiveLon: number;
    batteryPercentage: number | null;
    favorite: true;
};

type AppNotification = {
    id: string;
    type: NotificationType;
    title: string;
    message: string;
};

function isFavoriteHive(value: unknown): value is FavoriteHive {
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
        typeof value.hiveLat === "number" &&
        "hiveLon" in value &&
        typeof value.hiveLon === "number" &&
        "batteryPercentage" in value &&
        (typeof value.batteryPercentage === "number" ||
            value.batteryPercentage === null) &&
        "favorite" in value &&
        value.favorite === true
    );
}

function isFavoriteHiveList(value: unknown): value is FavoriteHive[] {
    return Array.isArray(value) && value.every(isFavoriteHive);
}

const NOTIFICATIONS_PLACEHOLDER: AppNotification[] = [
    { id: "n-1", type: "warning", title: "AVISO!", message: "Aviso" },
    { id: "n-2", type: "info", title: "INFORMAÇÃO!", message: "Informação" },
    { id: "n-3", type: "error", title: "ERRO!", message: "Erro" },
];
// Fim dos placeholders de notificações.

const NOTIFICATION_STYLES: Record<
    NotificationType,
    {
        container: string;
        title: string;
        message: string;
        iconColor: string;
    }
> = {
    warning: {
        container: "bg-[#FFD23F]",
        title: "text-[#E5446D]",
        message: "text-[#E5446D]",
        iconColor: "#FFFFFF",
    },
    info: {
        container: "bg-[#5CD6A0]",
        title: "text-[#1F8A5B]",
        message: "text-[#1F8A5B]",
        iconColor: "#FFFFFF",
    },
    error: {
        container: "bg-[#E8486B]",
        title: "text-white",
        message: "text-white",
        iconColor: "#FFFFFF",
    },
};

function FavoriteHiveCard({ hive }: { hive: FavoriteHive }) {
    return (
        <View className="flex-row items-center bg-[#FDE9C0] border border-[#C9A96E] rounded-xl px-3 py-3 mb-3 shadow-md">
            <View className="mr-4">
                <AppIcon icon={HiveIcon} size={64} color="#F5B400" />
            </View>

            <View className="flex-1">
                <Text className="text-sm font-semibold text-[#3B3022]">
                    {hive.hiveName?.trim() || `Colmeia #${hive.hiveId}`}
                </Text>
                <Text className="text-sm text-[#3B3022]">
                    GPS: {hive.hiveLat.toFixed(4)}, {hive.hiveLon.toFixed(4)}
                </Text>
                <Text className="text-sm text-[#3B3022]">
                    Bateria:{" "}
                    {hive.batteryPercentage === null
                        ? "N/D"
                        : `${hive.batteryPercentage}%`}
                </Text>
            </View>
        </View>
    );
}

function NotificationCard({
    notification,
    onDismiss,
}: {
    notification: AppNotification;
    onDismiss: () => void;
}) {
    const styles = NOTIFICATION_STYLES[notification.type];

    return (
        <View
            className={`flex-row items-center rounded-xl px-3 py-3 mb-3 shadow-md ${styles.container}`}
        >
            <View className="mr-3">
                {/* placeholder: ícone do tipo de notificação */}
                <AppIcon icon={BeeIcon} size={36} color={styles.iconColor} />
            </View>

            <View className="flex-1">
                <Text className={`text-base font-bold ${styles.title}`}>
                    {notification.title}
                </Text>
                <Text className={`text-sm ${styles.message}`}>
                    {notification.message}
                </Text>
            </View>

            <Pressable
                onPress={onDismiss}
                hitSlop={8}
                className="absolute top-1 right-2"
            >
                <Text className="text-white text-base font-bold">✕</Text>
            </Pressable>
        </View>
    );
}

export default function HiveScreen() {
    const [hives, setHives] = useState<FavoriteHive[]>([]);
    const [hivesLoading, setHivesLoading] = useState(true);
    const [hivesError, setHivesError] = useState<string | null>(null);
    const [reloadCount, setReloadCount] = useState(0);
    const [notifications, setNotifications] = useState<AppNotification[]>(
        NOTIFICATIONS_PLACEHOLDER,
    );
    const userId = getCurrentUserId();
    const accessToken = getCurrentAccessToken();

    const dismissNotification = (id: string) =>
        setNotifications((prev) => prev.filter((n) => n.id !== id));

    useEffect(() => {
        let active = true;

        async function loadFavoriteHives() {
            if (userId === null || accessToken === null) {
                setHivesError(
                    "Inicia sessão para consultar as tuas colmeias favoritas.",
                );
                setHivesLoading(false);
                return;
            }

            const apiUrl = process.env.EXPO_PUBLIC_API_URL?.trim();

            if (!apiUrl) {
                setHivesError("O URL da API não está configurado.");
                setHivesLoading(false);
                return;
            }

            setHivesLoading(true);
            setHivesError(null);

            try {
                const response = await fetch(`${apiUrl}/api/users/${userId}/hives/favourites`,
                    {
                        headers:
                        {
                            Accept: "application/json",
                            Authorization: `Bearer ${accessToken}`,
                        },
                    },
                );
                if (!response.ok) {
                    throw new Error(
                        `Não foi possível carregar as colmeias favoritas. Código de estado HTTP: ${response.status}`,
                    );
                }

                const responseBody: unknown = await response.json();
                if (!isFavoriteHiveList(responseBody)) {
                    throw new Error(
                        "A API devolveu uma lista de colmeias favoritas inválida.",
                    );
                }

                if (active) {
                    setHives(responseBody);
                }
            } 
            catch (loadError) {
                if (active) {
                    setHives([]);
                    setHivesError(
                        loadError instanceof Error
                            ? loadError.message
                            : "Não foi possível carregar as colmeias favoritas.",
                    );
                }
            } 
            finally {
                if (active) {
                    setHivesLoading(false);
                }
            }
        }

        void loadFavoriteHives();

        return () => {
            active = false;
        };
    }, [accessToken, reloadCount, userId]);

    return (
        <ScrollView
            className="flex-1 bg-[#F0F0F0]"
            contentContainerClassName="px-4 pt-8 pb-8"
        >
            {/* colmeias favoritas */}
            <View className="bg-[#FBF9F4] border border-gray-400 rounded-2xl px-3 pt-4 pb-6 mb-5">
                <Text className="text-xl font-semibold text-[#3B3022] text-center mb-4">
                    Colmeias Favoritas
                </Text>

                {hivesLoading ? (
                    <ActivityIndicator color="#F5B400" />
                ) : hivesError ? (
                    <View>
                        <Text className="text-sm text-[#B42318]">
                            {hivesError}
                        </Text>
                        {userId !== null && accessToken !== null ? (
                            <Pressable
                                onPress={() =>
                                    setReloadCount((count) => count + 1)
                                }
                                className="mt-3 self-start rounded-lg bg-[#F59E0B] px-4 py-2"
                            >
                                <Text className="font-semibold text-white">
                                    Tentar novamente
                                </Text>
                            </Pressable>
                        ) : null}
                    </View>
                ) : hives.length > 0 ? (
                    hives.map((hive) => (
                        <FavoriteHiveCard key={hive.hiveId} hive={hive} />
                    ))
                ) : (
                    <Text className="text-center text-sm text-[#3B3022]">
                        Ainda não tens colmeias favoritas.
                    </Text>
                )}
            </View>

            {/* últimas notificações */}
            <View className="bg-[#FBF9F4] border border-gray-400 rounded-2xl px-3 pt-4 pb-4">
                <Text className="text-xl font-semibold text-[#3B3022] mb-3 ml-6">
                    Ultimas Notificações
                </Text>

                <View className="px-3">
                    {notifications.map((notification) => (
                        <NotificationCard
                            key={notification.id}
                            notification={notification}
                            onDismiss={() =>
                                dismissNotification(notification.id)
                            }
                        />
                    ))}
                </View>
            </View>
        </ScrollView>
    );
}
