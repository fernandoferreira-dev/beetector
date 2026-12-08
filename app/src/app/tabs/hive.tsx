import { useState } from "react";
import { Pressable, Text, View } from "react-native";

import HivePopup from "@/components/hivePopup";

export default function HiveScreen() {
    const [isPopupVisible, setIsPopupVisible] = useState(false);

    return (
        <View className="flex-1 items-center justify-center bg-[#F0F0F0]">
            <Pressable
                onPress={() => setIsPopupVisible(true)}
                className="rounded-xl bg-[#F5B400] px-6 py-4"
            >
                <Text className="text-base font-semibold text-white">
                    Adicionar Colmeia
                </Text>
            </Pressable>

            <HivePopup
                visible={isPopupVisible}
                onClose={() => setIsPopupVisible(false)}
            />
        </View>
    );
}
