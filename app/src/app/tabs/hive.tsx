import { useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import BeeIcon from "@iconify-icons/roentgen/bee";
import PlusIcon from "@iconify-icons/mdi/plus";

import HivePopup, {
    SIMULATED_HIVE_CODE,
} from "@/components/app-hivePopup";
import { AppIcon } from "@/components/utilities/AppIcon";

export default function HiveScreen() {
    const [isPopupVisible, setIsPopupVisible] = useState(false);
    const [hiveIds, setHiveIds] = useState<number[]>([]);

    function handleHiveCodeSubmit(code: string) {
        if (code !== SIMULATED_HIVE_CODE) {
            return false;
        }

        setHiveIds((currentHiveIds) => [
            ...currentHiveIds,
            currentHiveIds.length + 1,
        ]);
        return true;
    }

    return (
        <View className="flex-1 bg-[#F0F0F0] px-4 pt-6">
            <Pressable
                onPress={() => setIsPopupVisible(true)}
                className="self-center rounded-xl bg-[#F5B400] px-6 py-4"
            >
                <Text className="text-base font-semibold text-white">
                    Adicionar Colmeia
                </Text>
            </Pressable>

            <ScrollView
                className="mt-5 w-full flex-1"
                contentContainerClassName="pb-6"
            >
                {hiveIds.map((hiveId) => (
                    <View
                        key={hiveId}
                        className="mb-2 flex-row items-center rounded-lg border border-[#EBD5A8] bg-[#F4E9D6] px-2 py-2"
                    >
                        <View className="mr-3 h-12 w-12 items-center justify-center rounded-full bg-[#FFF4D6]">
                            <AppIcon
                                icon={BeeIcon}
                                size={32}
                                color="#F5B400"
                            />
                        </View>

                        <Text className="flex-1 text-base font-bold text-black">
                            Colmeia #{hiveId}
                        </Text>

                        <Pressable
                            accessibilityRole="button"
                            accessibilityLabel={`Adicionar Colmeia #${hiveId}`}
                            className="ml-2 h-10 w-10 items-center justify-center rounded-lg bg-[#F59E0B]"
                            onPress={() => {
                                // TODO: define how discovered hives are added to the system.
                            }}
                        >
                            <AppIcon
                                icon={PlusIcon}
                                size={22}
                                color="#FFFFFF"
                            />
                        </Pressable>
                    </View>
                ))}
            </ScrollView>

            <HivePopup
                visible={isPopupVisible}
                onClose={() => setIsPopupVisible(false)}
                onSubmit={handleHiveCodeSubmit}
            />
        </View>
    );
}
