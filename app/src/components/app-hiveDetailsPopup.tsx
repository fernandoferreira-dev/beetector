import { useState } from "react";
import { Modal, Pressable, Text, View } from "react-native";

type HiveDetailsPopupProps = {
    visible: boolean;
    onClose: () => void;
    name?: string;
    status?: string;
    battery?: string;
    temperature?: string;
    humidity?: string;
    balance?: string;
    eventsCount?: number;
};

type Tab = "telemetria" | "eventos" | "observacoes";

export default function HiveDetailsPopup({
    visible,
    onClose,
    name = "Fernando -1",
    status = "Estado",
    battery = "xx%",
    temperature = "xx.x °C",
    humidity = "xx%",
    balance = "N/D",
    eventsCount = 0
}: HiveDetailsPopupProps) {
    const [tab, setTab] = useState<Tab>("telemetria");

    const tabs: { key: Tab; label: string }[] = [
        { key: "telemetria", label: "Telemetria" },
        { key: "eventos", label: `Eventos(${eventsCount})` },
        { key: "observacoes", label: "Observacoes" }
    ];

    return (
        <Modal
            animationType="fade"
            onRequestClose={onClose}
            transparent
            visible={visible}
        >
            <View className="flex-1 items-center justify-center px-5">
                <Pressable
                    accessibilityLabel="Fechar"
                    accessibilityRole="button"
                    className="absolute inset-0 bg-black/50"
                    onPress={onClose}
                />

                <View className="w-full rounded-2xl bg-white px-4 pb-5 pt-4 shadow-lg">
                    {/* Header */}
                    <View className="flex-row items-start justify-between">
                        <View className="flex-1 pr-2">
                            <Text
                                className="text-2xl font-bold text-black"
                                numberOfLines={1}
                            >
                                {name}
                            </Text>
                        </View>

                        <Pressable
                            accessibilityLabel="Fechar"
                            accessibilityRole="button"
                            hitSlop={12}
                            onPress={onClose}
                        >
                            <Text className="text-3xl font-bold leading-8 text-gray-500">
                                ✕
                            </Text>
                        </Pressable>
                    </View>

                    <View className="mt-3 border-b border-gray-300" />

                    {/* Tabs */}
                    <View className="mt-3 flex-row justify-between">
                        {tabs.map(({ key, label }) => {
                            const active = tab === key;
                            return (
                                <Pressable
                                    accessibilityRole="tab"
                                    accessibilityState={{ selected: active }}
                                    className={`border-b-2 px-1 pb-0.5 ${
                                        active
                                            ? "border-[#F5A011]"
                                            : "border-gray-500"
                                    }`}
                                    key={key}
                                    onPress={() => setTab(key)}
                                >
                                    <Text
                                        className={`text-base font-semibold ${
                                            active
                                                ? "text-[#F5A011]"
                                                : "text-gray-700"
                                        }`}
                                    >
                                        {label}
                                    </Text>
                                </Pressable>
                            );
                        })}
                    </View>

                    {tab === "telemetria" && (
                        <>
                            {/* Estado / Bateria */}
                            <View className="mt-4 rounded-2xl border border-gray-300 bg-gray-100 px-3 py-3">
                                <View className="flex-row items-center justify-between">
                                    <Text className="text-base text-gray-700">
                                        Estado Atual :
                                    </Text>
                                    <View className="rounded-full border border-gray-500 bg-white px-5 py-0.5">
                                        <Text className="text-base font-semibold text-black">
                                            {status}
                                        </Text>
                                    </View>
                                </View>

                                <View className="mt-2 flex-row items-center justify-between">
                                    <Text className="text-base text-gray-700">
                                        Bateria:
                                    </Text>
                                    <View className="flex-row items-center">
                                        <Text className="mr-3 text-base text-gray-700">
                                            {battery}
                                        </Text>
                                        <View className="flex-row items-center">
                                            <View className="h-4 w-9 rounded-[3px] border-2 border-black bg-green-500" />
                                            <View className="h-2 w-0.5 rounded-r-sm bg-black" />
                                        </View>
                                    </View>
                                </View>
                            </View>

                            {/* Últimas leituras */}
                            <View className="mt-4 rounded-2xl border border-gray-300 bg-gray-100 px-3 pb-4 pt-3">
                                <Text className="mb-3 text-xl text-gray-700">
                                    Ultimas Leituras
                                </Text>

                                <View className="flex-row gap-x-4">
                                    <View className="h-24 flex-1 rounded-2xl bg-[#F0A0B2] px-3 py-2 shadow-md">
                                        <Text className="text-center text-lg text-gray-700">
                                            Temperatura
                                        </Text>
                                        <Text className="mt-2 text-xs font-bold text-black">
                                            {temperature}
                                        </Text>
                                    </View>

                                    <View className="h-24 flex-1 rounded-2xl bg-[#A8E6CF] px-3 py-2 shadow-md">
                                        <Text className="text-center text-lg text-gray-700">
                                            Humidade
                                        </Text>
                                        <Text className="mt-2 text-xs font-bold text-black">
                                            {humidity}
                                        </Text>
                                    </View>
                                </View>

                                <View className="mt-4 rounded-2xl bg-[#F5C77E] px-3 py-2 shadow-md">
                                    <Text className="text-center text-lg text-gray-700">
                                        Variação estimada hoje
                                    </Text>
                                    <Text className="mt-2 text-center text-xs font-bold text-black">
                                        {balance}
                                    </Text>
                                </View>
                            </View>
                        </>
                    )}

                    {tab !== "telemetria" && (
                        <View className="mt-4 items-center rounded-2xl border border-gray-300 bg-gray-100 px-3 py-10">
                            <Text className="text-base text-gray-500">
                                Sem dados para mostrar.
                            </Text>
                        </View>
                    )}
                </View>
            </View>
        </Modal>
    );
}