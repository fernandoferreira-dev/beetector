import { useState } from "react";
import { Modal, Pressable, Text, TextInput, View } from "react-native";

type ProfilePopupProps = {
    visible: boolean;
    onClose: () => void;
};

export default function ProfilePopup({
    visible,
    onClose
}: ProfilePopupProps) {
    const [code, setCode] = useState("");
    const [error, setError] = useState<string | null>(null);

    function handleClose() {
        setCode("");
        setError(null);
        onClose();
    }

    return (
        <Modal
            onRequestClose={handleClose}
            transparent
            visible={visible}
        >
            <View className="flex-1 items-center justify-center px-6">
                <Pressable
                    accessibilityLabel="Fechar"
                    accessibilityRole="button"
                    className="absolute inset-0 bg-black/50"
                    onPress={handleClose}
                />

                <View className="w-full rounded-2xl border border-gray-300 bg-[#FBF9F4] px-4 pb-4 pt-5 shadow-lg">
                    <Text className="text-center text-2xl font-semibold text-[#5F5F5F]">
                        Perfil
                    </Text>

                </View>
            </View>
        </Modal>
    );
}
