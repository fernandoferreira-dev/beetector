import { Modal, Pressable, Text, View } from "react-native";

type ProfilePopupProps = {
    visible: boolean;
    onClose: () => void;
    username: string;
    email: string;
};

export default function ProfilePopup({
    visible,
    onClose,
    username,
    email
}: ProfilePopupProps) {
    return (
        <Modal
            animationType="fade"
            onRequestClose={onClose}
            transparent
            visible={visible}
        >
            <View className="flex-1 items-center justify-center px-6">
                <Pressable
                    accessibilityLabel="Fechar"
                    accessibilityRole="button"
                    className="absolute inset-0 bg-black/50"
                    onPress={onClose}
                />

                <View className="w-full rounded-2xl bg-white px-5 pb-5 pt-5 shadow-lg">
                    <View className="flex-row items-center justify-between border-b border-gray-300 pb-3">
                        <Text className="text-xl font-bold text-black">
                            Perfil
                        </Text>

                        <Pressable
                            accessibilityLabel="Fechar"
                            accessibilityRole="button"
                            hitSlop={12}
                            onPress={onClose}
                        >
                            <Text className="text-2xl font-bold leading-6 text-gray-500">
                                ✕
                            </Text>
                        </Pressable>
                    </View>

                    <View className="mt-4">
                        <Text className="mb-1 text-lg text-gray-600">
                            Nome:
                        </Text>
                        <View className="rounded-xl border border-gray-300 bg-white px-3 py-3">
                            <Text
                                className="text-base text-black"
                                numberOfLines={1}
                            >
                                {username}
                            </Text>
                        </View>
                    </View>

                    <View className="mt-4">
                        <Text className="mb-1 text-lg text-gray-600">
                            Email:
                        </Text>
                        <View className="rounded-xl border border-gray-300 bg-white px-3 py-3">
                            <Text
                                className="text-base text-black"
                                numberOfLines={1}
                            >
                                {email}
                            </Text>
                        </View>
                    </View>

                    <Pressable
                        accessibilityRole="button"
                        className="mt-6 items-center rounded-2xl bg-[#F5A011] py-3 active:opacity-80"
                        onPress={onClose}
                    >
                        <Text className="text-base font-bold text-white">
                            Fechar
                        </Text>
                    </Pressable>
                </View>
            </View>
        </Modal>
    );
}